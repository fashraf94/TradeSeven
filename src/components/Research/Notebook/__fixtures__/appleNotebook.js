// src/components/Research/Notebook/__fixtures__/appleNotebook.js
//
// A SAMPLE NOTEBOOK, on Apple, nine months old. The closes, the counts and the reports are real (January 2021 to December 30, 2026). The
// player, the three plans and every date a note was found are made up. A visit to an average is counted by a first, rough rule, not by the
// rule the app ends up with, so no count here is a fact to quote.
//
//   APPLE          today, December 30, 2026: ten notes and three plans
//   FIRST_LOOK     the same stock on March 20, 2026, with nothing in the notebook yet
//   FIRST_NOTES    the two notes that first day can find

const MARKET_DAYS = {
  2025: [
    '09-15', '09-16', '09-17', '09-18', '09-19', '09-22', '09-23', '09-24', '09-25', '09-26', '09-29', '09-30', '10-01', '10-02', '10-03', '10-06',
    '10-07', '10-08', '10-09', '10-10', '10-13', '10-14', '10-15', '10-16', '10-17', '10-20', '10-21', '10-22', '10-23', '10-24', '10-27', '10-28',
    '10-29', '10-30', '10-31', '11-03', '11-04', '11-05', '11-06', '11-07', '11-10', '11-11', '11-12', '11-13', '11-14', '11-17', '11-18', '11-19',
    '11-20', '11-21', '11-24', '11-25', '11-26', '11-28', '12-01', '12-02', '12-03', '12-04', '12-05', '12-08', '12-09', '12-10', '12-11', '12-12',
    '12-15', '12-16', '12-17', '12-18', '12-19', '12-22', '12-23', '12-24', '12-26', '12-29', '12-30', '12-31',
  ],
  2026: [
    '01-02', '01-05', '01-06', '01-07', '01-08', '01-09', '01-12', '01-13', '01-14', '01-15', '01-16', '01-20', '01-21', '01-22', '01-23', '01-26',
    '01-27', '01-28', '01-29', '01-30', '02-02', '02-03', '02-04', '02-05', '02-06', '02-09', '02-10', '02-11', '02-12', '02-13', '02-17', '02-18',
    '02-19', '02-20', '02-23', '02-24', '02-25', '02-26', '02-27', '03-02', '03-03', '03-04', '03-05', '03-06', '03-09', '03-10', '03-11', '03-12',
    '03-13', '03-16', '03-17', '03-18', '03-19', '03-20', '03-23', '03-24', '03-25', '03-26', '03-27', '03-30', '03-31', '04-01', '04-02', '04-06',
    '04-07', '04-08', '04-09', '04-10', '04-13', '04-14', '04-15', '04-16', '04-17', '04-20', '04-21', '04-22', '04-23', '04-24', '04-27', '04-28',
    '04-29', '04-30', '05-01', '05-04', '05-05', '05-06', '05-07', '05-08', '05-11', '05-12', '05-13', '05-14', '05-15', '05-18', '05-19', '05-20',
    '05-21', '05-22', '05-26', '05-27', '05-28', '05-29', '06-01', '06-02', '06-03', '06-04', '06-05', '06-08', '06-09', '06-10', '06-11', '06-12',
    '06-15', '06-16', '06-17', '06-18', '06-22', '06-23', '06-24', '06-25', '06-26', '06-29', '06-30', '07-01', '07-02', '07-06', '07-07', '07-08',
    '07-09', '07-10', '07-13', '07-14', '07-15', '07-16', '07-17', '07-20', '07-21', '07-22', '07-23', '07-24', '07-27', '07-28', '07-29', '07-30',
    '07-31', '08-03', '08-04', '08-05', '08-06', '08-07', '08-10', '08-11', '08-12', '08-13', '08-14', '08-17', '08-18', '08-19', '08-20', '08-21',
    '08-24', '08-25', '08-26', '08-27', '08-28', '08-31', '09-01', '09-02', '09-03', '09-04', '09-08', '09-09', '09-10', '09-11', '09-14', '09-15',
    '09-16', '09-17', '09-18', '09-21', '09-22', '09-23', '09-24', '09-25', '09-28', '09-29', '09-30', '10-01', '10-02', '10-05', '10-06', '10-07',
    '10-08', '10-09', '10-12', '10-13', '10-14', '10-15', '10-16', '10-19', '10-20', '10-21', '10-22', '10-23', '10-26', '10-27', '10-28', '10-29',
    '10-30', '11-02', '11-03', '11-04', '11-05', '11-06', '11-09', '11-10', '11-11', '11-12', '11-13', '11-16', '11-17', '11-18', '11-19', '11-20',
    '11-23', '11-24', '11-25', '11-27', '11-30', '12-01', '12-02', '12-03', '12-04', '12-07', '12-08', '12-09', '12-10', '12-11', '12-14', '12-15',
    '12-16', '12-17', '12-18', '12-21', '12-22', '12-23', '12-24', '12-28', '12-29', '12-30',
  ],
};
const DATES = Object.entries(MARKET_DAYS).flatMap(([year, days]) => days.map((day) => `${year}-${day}`));
const CLOSES = [
  236.70, 238.15, 238.99, 237.88, 245.50, 256.08, 254.43, 252.31, 256.87, 255.46, 254.43, 254.63, 255.45, 257.13, 258.02, 256.69, 256.48, 258.06,
  254.04, 245.27, 247.66, 247.77, 249.34, 247.45, 252.29, 262.24, 262.77, 258.45, 259.58, 262.82, 268.81, 269.00, 269.70, 271.40, 270.37, 269.05,
  270.04, 270.14, 269.77, 268.47, 269.43, 275.25, 273.47, 272.95, 272.41, 267.46, 267.44, 268.56, 266.25, 271.49, 275.92, 276.97, 277.55, 278.85,
  283.10, 286.19, 284.15, 280.70, 278.78, 277.89, 277.18, 278.78, 278.03, 278.28, 274.11, 274.61, 271.84, 272.19, 273.67, 270.97, 272.36, 273.81,
  273.40, 273.76, 273.08, 271.86, 271.01, 267.26, 262.36, 260.33, 259.04, 259.37, 260.25, 261.05, 259.96, 258.21, 255.53, 246.70, 247.65, 248.35,
  248.04, 255.41, 258.27, 256.44, 258.28, 259.48, 270.01, 269.48, 276.49, 275.91, 278.12, 274.62, 273.68, 275.50, 261.73, 255.78, 263.88, 264.35,
  260.58, 264.58, 266.18, 272.14, 274.23, 272.95, 264.18, 264.72, 263.75, 262.52, 260.29, 257.46, 259.88, 260.83, 260.81, 255.76, 250.12, 252.82,
  254.23, 249.94, 248.96, 247.99, 251.49, 251.64, 252.62, 252.89, 248.80, 246.63, 253.79, 255.63, 255.92, 258.86, 253.50, 258.90, 260.49, 260.48,
  259.20, 258.83, 266.43, 263.40, 270.23, 273.05, 266.17, 273.17, 273.43, 271.06, 267.61, 270.71, 270.22, 271.35, 280.14, 276.83, 284.18, 287.51,
  287.44, 293.32, 292.68, 294.80, 298.87, 298.21, 300.23, 297.84, 298.97, 302.25, 304.99, 308.82, 308.33, 310.85, 312.51, 312.06, 306.31, 315.20,
  310.26, 311.23, 307.34, 301.54, 290.55, 291.58, 295.63, 291.13, 296.42, 299.24, 295.95, 298.01, 297.01, 294.30, 293.08, 275.15, 283.78, 281.74,
  289.36, 294.38, 308.63, 312.66, 310.66, 313.39, 316.22, 315.32, 317.31, 314.86, 327.50, 333.26, 333.74, 326.59, 327.74, 325.89, 321.66, 333.02,
  336.91, 340.08, 338.19, 333.43, 308.91, 303.42, 309.38, 311.00, 312.41, 313.33, 308.26, 304.91, 302.25, 305.26, 305.93, 305.59, 310.03, 316.83,
  311.30, 309.35, 310.34, 309.90, 313.45, 314.58, 319.70, 316.85, 325.13, 324.96, 328.21, 319.97, 316.22, 315.34, 326.57, 332.27, 333.08, 331.34,
  332.41, 337.00, 336.13, 338.98, 339.75, 337.02, 335.92, 341.07, 338.40, 329.40, 333.02, 330.32, 333.69, 332.89, 333.63, 336.67, 340.42, 336.64,
  340.97, 341.27, 342.96, 342.00, 343.46, 342.94, 339.50, 343.99, 348.22, 347.73, 343.91, 347.10, 343.83, 348.91, 344.63, 338.32, 331.90, 349.51,
  344.17, 342.37, 350.69, 348.51, 355.63, 354.88, 356.27, 352.78, 351.91, 352.45, 349.21, 342.56, 349.08, 354.07, 355.58, 358.54, 354.00, 351.19,
  350.95, 346.85, 345.87, 349.46, 354.05, 352.27, 341.43, 338.65, 332.67, 327.68, 326.57, 328.73, 337.76, 342.01, 341.54, 342.43, 345.67, 343.76,
  343.40, 339.98,
];
const upTo = (day) => { const n = DATES.filter((d) => d <= day).length; return { dates: DATES.slice(0, n), closes: CLOSES.slice(0, n) }; };

/** Every time the price came back to its 200-day average since 2021: how far from it, in percent, on the six days before, that day, and until it was settled. */
const VISITS = [
  { day: '2021-05-12', result: 'held', pct: 3.8, path: [4.79, 4.87, 6.07, 6.31, 3.42, 2.52, -0.15, 1.51, 3.38] },
  { day: '2021-05-28', result: 'held', pct: 4.7, path: [2.93, 1.34, 2.64, 2.41, 2.31, 0.98, 0.4, 0.09, 0.68, -0.58, 1.27, 1.24, 1.88, 2.18, 1.36, 2.34, 4.84] },
  { day: '2022-03-14', result: 'held', pct: 6, path: [6.78, 4.14, 2.81, 6.29, 3.29, 0.73, -2.03, 0.78, 3.59] },
  { day: '2022-04-26', result: 'held', pct: 4.4, path: [4.14, 5.52, 5.33, 4.75, 1.77, 2.4, -1.46, -1.64, 2.76] },
  { day: '2022-05-05', result: 'fell', pct: -3, path: [-1.64, 2.76, -1.03, -0.87, 0.03, 4.06, -1.77, -1.48, -4.76] },
  { day: '2022-08-29', result: 'fell', pct: -3.5, path: [6.89, 4.38, 4.11, 4.25, 5.74, 1.71, 0.28, -1.29, -2.36, -1.93, -3.28] },
  { day: '2023-02-24', result: 'held', pct: 4.9, path: [5.34, 4.26, 3.5, 0.8, 1.12, 1.48, -0.33, 0.51, 0.16, -1.27, -0.86, 2.6, 4.48] },
  { day: '2023-10-26', result: 'held', pct: 4.2, path: [4.03, 3.65, 1.99, 1.91, 2.04, 0.54, -2.04, -1.35, -0.25, -0.07, 1.69] },
  { day: '2024-02-14', result: 'neither', pct: -1.8, path: [3.61, 3.6, 2.94, 3.16, 2.16, 0.97, 0.44, 0.24, -0.64, -1.08, -0.72, 0.37, -0.66, -1.43, -0.65, -1.33, -1.72] },
  { day: '2025-03-10', result: 'fell', pct: -4.6, path: [7.07, 5.26, 4.22, 4.03, 3.74, 5.28, 0.09, -2.89, -4.64] },
  { day: '2026-03-20', result: 'held', pct: 3.1, path: [4.25, 1.85, 2.84, 3.3, 1.45, 0.96, 0.47, 1.79, 1.75, 2.04, 2.04, 0.3, -0.67, 2.1, 2.72] },
];
/** Each report: its day, the next day's move and the move a month (twenty market days) later, in percent. */
const REPORTS = [
  ['2024-08-01', 0.7, 5.2], ['2024-10-31', -1.3, 5.1], ['2025-01-30', -0.7, 1.8], ['2025-05-01', -3.7, -5.8], ['2025-07-31', -2.5, 12],
  ['2025-10-30', -0.4, 2.7], ['2026-01-29', 0.5, 2.3], ['2026-04-30', 3.2, 15], ['2026-07-30', -7.4, -5.7], ['2026-11-02', -1.9, 3.8],
];
/** Days out of 100 on which Apple and Microsoft moved the same way; 2026 as it stood on a day. */
const SAME_WAY = [[2021, 78], [2022, 81], [2023, 74], [2024, 64], [2025, 62]];

const visits = (n) => ({ kind: 'visits', line: '200-day average', visits: VISITS.slice(0, n) });
const afterReports = (from, says, place) => ({ kind: 'moves', says, moves: REPORTS.slice(from, from + 8).map((r) => ({ day: r[0], pct: r[place] })) });
const sameWay = (thisYear) => ({ kind: 'years', caption: 'Days out of 100, the same way', even: { value: 50, label: 'a coin flip' }, years: [...SAME_WAY, ...(thisYear ? [[2026, thisYear]] : [])].map(([year, value]) => ({ year, value })) });
const sales = (iPhone, services, rest) => ({
  kind: 'share', caption: 'Of every $100 Apple takes in.',
  parts: [{ name: 'iPhone', pct: iPhone, own: true }, { name: 'Services', pct: services }, { name: 'The rest', pct: rest }],
});
/** One count beside others, so that a good one cannot stand alone. The rows marked `own` take the note's own count. */
const compared = ({ nine, anyDay, averages, verdict }) => ({
  kind: 'compared', verdict,
  rows: [{ name: 'Apple at its 200-day average', own: true }, { name: 'Nine other big tech stocks at theirs', n: nine[0], of: nine[1] }, { name: 'Apple on any day at all', n: anyDay[0], of: anyDay[1] }],
  others: { title: 'Its other averages', rows: [...['20-day', '50-day', '100-day'].map((name, i) => ({ name, held: averages[i][0], fell: averages[i][1], neither: averages[i][2] })), { name: '200-day', own: true }] },
});

const HELD_MEANS = 'The 200-day average is the average price of its last 200 trading days. Held means it rose 3% before it fell 3%, within ten trading days.';
const FIRST_AVERAGE = {
  line: 'It held its 200-day average 6 of the 10 times it came back.', proof: visits(10), foot: { label: 'Right now', text: 'Back at it today, for the 11th time.' },
  more: [compared({ nine: [52, 106], anyDay: [565, 1299], averages: [[16, 18, 7], [6, 13, 4], [6, 10, 4]], verdict: 'Better than usual, on only 10 times. A habit, not a rule.' })],
};
/** The 11th time held too. What its count is set beside was counted again with it, and once more in the last check. */
const SECOND_AVERAGE = { more: [compared({ nine: [52, 106], anyDay: [565, 1307], averages: [[16, 18, 7], [6, 13, 4], [6, 10, 4]], verdict: 'Better than usual, on only 11 times. A habit, not a rule.' })] };
const FIRST_SALES = { proof: sales(50, 26, 24), how: 'For the year that ended in September 2025.', foot: { label: 'Source', text: 'Apple’s yearly report', day: '2025-10-31' } };
const SAME_MEANS = 'Days when both rose or both fell, out of 100. A coin flip gives about 50.';
/* Out of 100 days since January 2021: how often it fell on any day at all, and how often it was higher twenty trading days later. */
const DAY_AFTER = 'The last price before each report against the close of the next day. On any day at all it fell 46 times in 100.';
const aMonthLater = (from, times, anyDay) => ({
  ...afterReports(from, 'rose', 2), title: 'A month later', line: `A month later it was higher ${times} times.`,
  how: `Twenty trading days after each report, against the last price before it. From any day at all it was higher ${anyDay} times in 100.`,
});
const RESULTS = { label: 'Source', text: 'Apple’s yearly results', day: '2026-11-02' };

const COMPANY = [
  {
    id: 'phone', shelf: 'company', day: '2026-03-23', by: 'research', byName: 'Shadow', source: 'dig', state: 'true',
    line: 'About half of what Apple sells is the iPhone.', short: 'About half of its sales are the iPhone',
    proof: sales(53, 26, 21), how: 'For the year that ended in September 2026.', foot: RESULTS,
    earlier: [{ until: '2026-11-03', ...FIRST_SALES }],
    story: [
      { day: '2026-03-23', text: 'Found by Dig Deeper. Then it was $50 of every $100.' },
      { day: '2026-06-02', text: 'Came back beside your second plan.', cameBack: true },
      { day: '2026-11-02', text: 'Apple’s yearly results. Now $53 of every $100.' },
    ],
  },
  {
    id: 'sales', shelf: 'company', day: '2026-11-03', by: 'research', byName: 'Shadow', source: 'check', state: 'true',
    line: 'Apple’s sales rose 15% this year, to a record.', short: 'Its sales rose 15% this year',
    proof: { kind: 'pair', rows: [{ name: 'Year to Sep 2025', value: 416, text: '$416 billion' }, { name: 'Year to Sep 2026', value: 479, text: '$479 billion', own: true }] },
    how: 'All of Apple’s sales, for the year that ended in September.', foot: RESULTS,
    story: [
      { day: '2026-11-03', text: 'Found by a nightly check, the morning after the report.' },
      { day: '2026-12-30', text: 'Came back beside a new plan.', cameBack: true },
    ],
  },
  {
    id: 'chips', shelf: 'company', day: '2026-11-04', by: 'research', byName: 'Shadow', source: 'dig', state: 'true',
    line: 'Apple’s CEO says memory chip prices are like nothing before.', short: 'Memory chip prices are like nothing before',
    proof: { kind: 'quote', text: '“What we’re seeing with memory pricing right now is unprecedented.”', by: 'John Ternus, Apple’s CEO' },
    how: 'After the cost of making what it sells, Apple expects $45 to $46 of every $100 to be left this winter. In the summer it was $48.', foot: { label: 'Source', text: 'Apple’s call with investors', day: '2026-11-02' },
    story: [{ day: '2026-11-04', text: 'Found by Dig Deeper.' }, { day: null, text: 'It has not come back yet.' }],
  },
];

const HABITS = [
  {
    id: 'average', shelf: 'habits', day: '2026-03-20', by: 'archetype', byName: 'Trend Follower', source: 'chart', state: 'holds',
    line: 'It held its 200-day average 7 of the 11 times it came back.', short: 'It held its 200-day average',
    proof: visits(11), how: HELD_MEANS, foot: { label: 'Right now', text: 'The price is 8% above it.' },
    more: [compared({ nine: [58, 115], anyDay: [654, 1495], averages: [[20, 19, 9], [11, 14, 5], [8, 10, 4]], verdict: 'Better than usual, on only 11 times. A habit, not a rule.' })],
    earlier: [{ until: '2026-04-01', ...FIRST_AVERAGE }, { until: '2026-12-30', ...SECOND_AVERAGE }],
    story: [
      { day: '2026-03-20', text: 'Found in the chart. It had held 6 of 10 times.' },
      { day: '2026-03-23', text: 'Came back beside your first plan.', cameBack: true },
      { day: '2026-04-01', text: 'The 11th time. It held again.' },
      { day: '2026-12-29', text: 'Checked again. Still holds.', night: true },
    ],
  },
  {
    id: 'microsoft', shelf: 'habits', day: '2026-04-08', by: 'archetype', byName: 'Trend Follower', source: 'lab', state: 'stopped',
    line: 'It no longer moves with Microsoft.', short: 'It no longer moves with Microsoft',
    proof: sameWay(56), how: `${SAME_MEANS} Beside the whole market it was 84 in 2022, and 62 this year.`,
    foot: { label: 'Before', text: '“It moves with Microsoft.”' },
    earlier: [
      { until: '2026-05-13', state: 'holds', line: 'It moves with Microsoft.', short: 'It moves with Microsoft', proof: sameWay(null), how: SAME_MEANS, foot: { label: 'Two years', text: 'The same way on 63 of 100 days.' } },
      { until: '2026-08-28', proof: sameWay(53), how: SAME_MEANS, foot: { label: 'Before', text: '“It moves with Microsoft.”' } },
    ],
    story: [
      { day: '2026-04-08', text: 'Found in the Correlation Lab. The same way on 63 of 100 days, over two years.' },
      { day: '2026-05-13', text: 'A nightly check: 54 of 100 over six months. It stopped holding.' },
      { day: '2026-08-28', text: 'Checked again: 56 of 100 this year. Not back.' },
    ],
  },
  {
    id: 'reports', shelf: 'habits', day: '2026-07-27', by: 'archetype', byName: 'Trend Follower', source: 'check', state: 'holds',
    line: 'It fell the day after 6 of its last 8 reports.', short: 'It fell the day after its reports',
    proof: afterReports(2, 'fell', 1), how: DAY_AFTER, foot: { label: 'Next report', text: 'Expected in late January' },
    more: [aMonthLater(2, '6 of the 8', 60)],
    earlier: [
      { until: '2026-07-31', line: 'It fell the day after 5 of its last 8 reports.', proof: afterReports(0, 'fell', 1), more: [aMonthLater(0, '7 of the 8', 59)], foot: { label: 'Next report', text: 'In three days' } },
      { until: '2026-08-27', proof: afterReports(1, 'fell', 1), more: [aMonthLater(0, '7 of the 8', 60)], foot: { label: 'Next report', text: 'Expected in early November' } },
      { until: '2026-11-03', proof: afterReports(1, 'fell', 1), more: [aMonthLater(1, '6 of the 8', 59)], foot: { label: 'Next report', text: 'Expected in early November' } },
      { until: '2026-12-01', more: [aMonthLater(1, '6 of the 8', 60)], foot: { label: 'Next report', text: 'Expected in late January' } },
    ],
    story: [
      { day: '2026-07-27', text: 'Found by a nightly check, three days before a report. It was 5 of 8.' },
      { day: '2026-07-31', text: 'It fell again, 7%. Now 6 of 8.' },
      { day: '2026-08-27', text: 'A month after that report it was 6% lower.' },
      { day: '2026-11-03', text: 'It fell 2%. Still 6 of 8.' },
      { day: '2026-12-01', text: 'A month after that report it was 4% higher.' },
      { day: '2026-12-30', text: 'Came back beside a new plan.', cameBack: true },
    ],
  },
];

const PLAYS = [
  {
    id: 'sold', shelf: 'plays', day: '2026-05-28', by: 'filmRoom', source: 'review', planId: 'first', state: 'played',
    line: 'We sold two days before its report. A month later it was 15% higher.', short: 'We sold two days before its report',
    proof: { kind: 'plan', planId: 'first', report: '2026-04-30', later: '2026-05-28' }, foot: { label: 'Came back', text: 'Beside your plan of Jul 9' },
    story: [
      { day: '2026-03-23', text: 'Bought at $251.49.' },
      { day: '2026-04-28', text: 'Sold at $270.71, up 7.6%.' },
      { day: '2026-04-30', text: 'Apple’s report. It rose 3% the next day.' },
      { day: '2026-05-28', text: 'The Film Room wrote this down.' },
      { day: '2026-07-09', text: 'Came back beside your third plan. You held on.', cameBack: true },
    ],
  },
  {
    id: 'climb', shelf: 'plays', day: '2026-06-10', by: 'filmRoom', source: 'review', planId: 'second', state: 'played',
    line: 'We bought it after it had climbed 16% in a month. It fell 8% in a week.', short: 'We bought it after a 16% climb',
    proof: { kind: 'plan', planId: 'second', since: '2026-04-30' }, foot: { label: 'Your plan', text: 'In at $315.20, out at $290.55' },
    story: [
      { day: '2026-06-02', text: 'Bought at $315.20, after a 16% climb.' },
      { day: '2026-06-09', text: 'Out at $290.55, down 7.8%.' },
      { day: '2026-06-10', text: 'The Film Room wrote this down.' },
    ],
  },
  {
    id: 'own', shelf: 'plays', day: '2026-06-10', by: 'player', source: 'own', state: 'own',
    line: '“I buy it when everyone is excited. Next time I wait a week.”', short: '“I buy it when everyone is excited.”',
    proof: { kind: 'plan', planId: 'second', since: '2026-04-30' }, foot: { label: 'You wrote it', text: 'The day after that plan ended' },
    story: [
      { day: '2026-06-10', text: 'You wrote it after your second plan.' },
      { day: '2026-07-09', text: 'Came back beside your third plan.', cameBack: true },
    ],
  },
  {
    id: 'held', shelf: 'plays', day: '2026-08-05', by: 'filmRoom', source: 'review', planId: 'third', state: 'played',
    line: 'We held it through its report. A 5% gain became a 2% loss.', short: 'We held it through its report',
    proof: { kind: 'plan', planId: 'third', report: '2026-07-30' }, foot: { label: 'Your plan', text: 'In at $316.22, out at $308.91' },
    story: [
      { day: '2026-07-09', text: 'Bought at $316.22.' },
      { day: '2026-07-30', text: 'Up 5.4%. The report came that evening.' },
      { day: '2026-07-31', text: 'Out at $308.91, down 2.3%.' },
      { day: '2026-08-05', text: 'The Film Room wrote this down.' },
      { day: '2026-12-30', text: 'Came back beside a new plan.', cameBack: true },
    ],
  },
];

export const APPLE = {
  symbol: 'AAPL', name: 'Apple', since: '2026-03-20', today: '2026-12-30',
  agents: { research: 'Shadow', archetype: 'Trend Follower' },
  prices: upTo('2026-12-30'),
  plans: [
    { id: 'first', from: '2026-03-23', to: '2026-04-28', entry: 251.49, exit: 270.71, movePct: 7.6 },
    { id: 'second', from: '2026-06-02', to: '2026-06-09', entry: 315.2, exit: 290.55, movePct: -7.8 },
    { id: 'third', from: '2026-07-09', to: '2026-07-31', entry: 316.22, exit: 308.91, movePct: -2.3 },
  ],
  notes: [...COMPANY, ...HABITS, ...PLAYS],
  unknown: {
    company: { question: 'How much of it rides on China?', how: 'Dig Deeper can find it.', act: 'dig' },
    habits: { question: 'What does it do after your Trend Follower’s pattern?', how: 'A nightly check finds it once it has seen five. So far there are two.', act: null },
    plays: { question: 'How do we do when we wait for the pattern?', how: 'The next Film Room review can find it.', act: null },
  },
};

export const FIRST_LOOK = {
  ...APPLE, today: '2026-03-20', prices: upTo('2026-03-20'), plans: [], notes: [],
  unknown: {
    company: { question: 'What powers Apple?', how: 'Dig Deeper can find it.', act: 'dig' },
    habits: { question: 'How does Apple behave?', how: 'A look at the chart can find its first habit.', act: 'chart' },
    plays: { question: 'How do we play it?', how: 'This shelf starts with your first plan.', act: null },
  },
};

const found = (id, words, text) => ({ ...APPLE.notes.find((note) => note.id === id), day: '2026-03-20', isNew: true, earlier: undefined, ...words, story: [{ day: '2026-03-20', text }] });
export const FIRST_NOTES = {
  phone: found('phone', FIRST_SALES, 'Found by Dig Deeper: $50 of every $100.'),
  average: found('average', FIRST_AVERAGE, 'Found in the chart. It had held 6 of 10 times.'),
};
