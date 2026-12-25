// src/components/CommandCenter/hub/guideExamples.js
//
// The onboarding guide, session 2 — THE EXAMPLE EACH OFFERED ARCHETYPE PLAYS WHILE THE AGENTS WORK, as data (Dec 24, 2026; W1 to W4).
//   - THE PRICES ARE MADE UP, and every screen that draws them says so. What is said about them is not: the averages, the steps and their
//     sentences, the stop and the target are the real pattern reader's own answer for these sixty days. A test beside that reader asks it
//     again and compares (guideExamples.test.js under api/, which also writes the table below again after a change that is meant).
//   - IT ASKS THE SERVER NOTHING. It ships with the screen, so it plays whether or not the plan page's own chart is on.
//   - ITS DAYS HAVE NO DATE. A day is called `example-012`, and `chartDay` says "day 12" for it: a fixed date would grow old, and a real one
//     would make the example look like a real night. A chart of real prices gets its market dates from the same function, unchanged.
// Pure: no React, clock, storage or read.

import { formatHubMarketDate } from './activityDates';
import { GUIDE_COPY } from './guideCopy';

/** The average the Diversifier's sentence names (W2), in days. */
export const EXAMPLE_AVERAGE = 50;

/** By the archetype's code. `days`, the oldest first: open, high, low, close, volume, 20-day average, 50-day average. `said`: the reader's answer. */
const MADE = /* @__PURE__ */ Object.freeze({
  // <answers>
  momentum_chaser: {
    days: [
      [42.25, 42.79, 41.85, 42.71, 1701, 41.9265, 41.0552], [42.83, 43.21, 42.48, 43.1, 1357, 42.0125, 41.1172], [43.23, 43.72, 43.09, 43.25, 1567, 42.105, 41.182],
      [43.36, 43.64, 43.03, 43.26, 1392, 42.195, 41.2468], [43.39, 43.58, 42.95, 43.27, 1053, 42.2825, 41.3114], [43.17, 44.18, 43.02, 43.68, 1771, 42.387, 41.384],
      [43.65, 44.42, 43.32, 44.12, 1717, 42.5105, 41.4652], [44.12, 44.31, 43.41, 43.86, 1708, 42.618, 41.541], [43.87, 44.39, 43.76, 44.15, 1501, 42.737, 41.6224],
      [44.14, 44.51, 44.04, 44.4, 1192, 42.865, 41.7086], [44.53, 45.02, 44.03, 44.49, 957, 42.9945, 41.7962], [44.53, 44.89, 43.85, 44.13, 1075, 43.103, 41.8764],
      [44.01, 44.41, 43.59, 43.98, 1293, 43.2015, 41.9534], [44.04, 44.58, 43.93, 44.14, 1319, 43.305, 42.0334], [44.05, 44.23, 43.63, 43.94, 1099, 43.396, 42.1092],
      [43.88, 44.32, 43.44, 44.17, 1587, 43.4955, 42.1894], [44.21, 44.57, 43.91, 44.31, 1110, 43.5995, 42.272], [44.23, 44.7, 43.97, 44.45, 1235, 43.7075, 42.3572],
      [44.45, 44.73, 43.9, 44.1, 1445, 43.7955, 42.4352], [44.03, 44.59, 43.6, 44.15, 1054, 43.883, 42.5108], [44.06, 44.65, 43.97, 44.31, 1038, 43.963, 42.5864],
      [44.22, 44.67, 43.86, 44.23, 1548, 44.0195, 42.657], [44.25, 44.51, 43.75, 43.91, 1399, 44.0525, 42.7178], [43.83, 44.53, 43.71, 44.27, 1289, 44.103, 42.7826],
      [44.32, 45.05, 44.13, 44.78, 1184, 44.1785, 42.8542], [44.88, 45.27, 44.32, 44.75, 1447, 44.232, 42.9246], [44.81, 45.53, 44.35, 45.05, 1287, 44.2785, 43.0006],
      [45.07, 45.5, 44.66, 45.37, 1215, 44.354, 43.0826], [45.25, 45.77, 44.81, 45.33, 1514, 44.413, 43.1632], [45.38, 45.52, 45.13, 45.38, 1376, 44.462, 43.2442],
      [45.26, 46.03, 45.17, 45.61, 1119, 44.518, 43.3294], [45.63, 46.78, 45.41, 46.32, 1352, 44.6275, 43.4282], [46.35, 46.44, 45.92, 46.23, 1277, 44.74, 43.5248],
      [46.1, 47.27, 45.98, 46.94, 1588, 44.88, 43.6344], [47.06, 47.53, 46.7, 46.81, 1695, 45.0235, 43.7402], [46.92, 47.47, 46.75, 47.28, 1067, 45.179, 43.854],
      [47.42, 47.73, 46.94, 47.43, 997, 45.335, 43.9696], [47.53, 47.92, 47.08, 47.23, 1404, 45.474, 44.08], [47.32, 47.74, 47.15, 47.48, 1374, 45.643, 44.1942],
      [47.4, 47.84, 47.05, 47.54, 1315, 45.8125, 44.3082], [47.66, 48.59, 47.22, 48.2, 1809, 46.007, 44.4342], [48.32, 48.47, 48.23, 48.35, 1427, 46.213, 44.562],
      [48.3, 49.32, 48.1, 48.97, 1440, 46.466, 44.7012], [48.86, 49.43, 48.41, 49.11, 1236, 46.708, 44.842], [48.97, 50.02, 48.6, 49.72, 1276, 46.955, 44.994],
      [49.58, 50.37, 49.24, 50.08, 1798, 47.2215, 45.152], [50.21, 50.74, 49.92, 50.27, 1187, 47.4825, 45.3128], [50.32, 50.85, 50.12, 50.62, 1206, 47.745, 45.4794],
      [50.74, 51.19, 50.56, 51.01, 1321, 48.029, 45.6528], [51.15, 51.65, 50.18, 50.57, 1804, 48.2885, 45.8162], [50.54, 51.03, 50.28, 50.41, 1394, 48.5285, 45.9702],
      [50.5, 50.96, 49.83, 49.97, 1215, 48.711, 46.1076], [50.11, 50.52, 48.94, 49.42, 1293, 48.8705, 46.231], [49.34, 49.82, 48.65, 49.15, 1466, 48.981, 46.3488],
      [49.3, 49.55, 48.58, 48.89, 1387, 49.085, 46.4612], [48.96, 49.34, 48.49, 49.19, 1663, 49.1805, 46.5714], [49.32, 49.74, 48.64, 48.93, 1167, 49.2555, 46.6676],
      [48.82, 49.12, 48.65, 48.76, 1257, 49.332, 46.7656], [48.71, 48.97, 48.6, 48.7, 933, 49.393, 46.8566], [48.73, 50.35, 48.63, 49.88, 1668, 49.51, 46.9662],
    ],
    said: {
      state: 'found',
      pattern: 'pullback_resume',
      through: 6,
      latest: { close: { value: 49.88, text: '$49.88' }, sma20: { value: 49.51, text: '$49.51' }, sma50: { value: 46.9662, text: '$46.97' } },
      tiles: { stop: '3.1% below the close', target: '3.5% above the close', ratio: 'The target is 1.1 times as far as the stop.' },
      levels: { high20: { value: 51.65, text: '$51.65', day: 'example-050' }, stop: { value: 48.354275, text: '$48.35' }, target: { value: 51.65, text: '$51.65' } },
      fund: { moves: { from: 'example-040', to: 'example-060' } },
      steps: [
        { number: 1, check: 'regime_stack', heading: 'The trend is up', holds: true, day: 'example-060', line: 'Its 20-day average ($49.51) is above its 50-day average ($46.97).' },
        { number: 2, check: 'slow_rising', heading: 'The 50-day is rising', holds: true, day: 'example-060', line: 'The 50-day average is $46.97, up from $46.46 five sessions ago.' },
        { number: 3, check: 'pullback_touch', heading: 'It dipped to its 20-day average', holds: true, day: 'example-059', line: 'On day 59 its low was $48.60, at or under the average ($49.51).' },
        { number: 4, check: 'pullback_close', heading: 'It closed back above', holds: true, day: 'example-060', line: 'It closed at $49.88, above the average ($49.51).' },
        { number: 5, check: 'extension', heading: 'It is not stretched', holds: true, day: 'example-060', line: 'The close ($49.88) is at or under my limit of $51.48.' },
        { number: 6, check: 'levels', heading: 'That sets the stop and the target', holds: true, day: 'example-060', line: 'Stop $48.35: just under the dip\'s low. Target $51.65: the 20-session high.' },
      ],
    },
  },
  diversifier: {
    days: [
      [61.16, 61.55, 60.52, 60.96, 1239, 60.538, 59.5496], [60.89, 61.53, 60.38, 61.16, 1670, 60.602, 59.6148], [61.16, 61.68, 60.74, 61.28, 1640, 60.668, 59.6816],
      [61.19, 61.45, 60.61, 60.98, 1058, 60.715, 59.7414], [61.14, 61.45, 60.83, 60.91, 1062, 60.7545, 59.799], [60.96, 61.18, 60.65, 60.82, 1312, 60.7855, 59.8538],
      [60.92, 61.15, 60.3, 60.75, 1111, 60.809, 59.9064], [60.75, 61.44, 60.55, 61.12, 1295, 60.847, 59.9654], [61.11, 61.64, 60.84, 61.26, 1639, 60.888, 60.0264],
      [61.21, 61.77, 60.96, 61.65, 1230, 60.9445, 60.0942], [61.81, 61.95, 60.89, 61.41, 1510, 60.985, 60.1564], [61.33, 62.25, 61, 61.73, 1680, 61.0395, 60.2226],
      [61.82, 62.14, 61.3, 61.59, 1517, 61.0845, 60.2834], [61.69, 62.41, 61.47, 62.06, 1654, 61.151, 60.3512], [62.09, 62.53, 61.89, 62.2, 1095, 61.222, 60.4192],
      [62.14, 62.72, 62.03, 62.34, 1457, 61.298, 60.4876], [62.26, 63.52, 61.72, 63, 1852, 61.4045, 60.5666], [62.88, 63.3, 62.47, 63.15, 1536, 61.5165, 60.6462],
      [63.22, 63.46, 62.9, 63.3, 1321, 61.6335, 60.7262], [63.26, 63.61, 62.75, 63.15, 1543, 61.741, 60.8024], [63.31, 63.81, 62.81, 63.67, 1245, 61.8765, 60.8882],
      [63.79, 64.19, 63.71, 63.88, 1519, 62.0125, 60.9774], [63.74, 64.35, 63.6, 63.86, 1645, 62.1415, 61.0652], [63.9, 64.01, 63.72, 63.83, 1575, 62.284, 61.1516],
      [63.79, 63.87, 63.13, 63.49, 1262, 62.413, 61.2304], [63.37, 63.78, 63.22, 63.58, 1058, 62.551, 61.3102], [63.58, 63.92, 63.33, 63.74, 1633, 62.7005, 61.3924],
      [63.74, 64.45, 63.45, 64.37, 1832, 62.863, 61.4864], [64.38, 64.95, 63.88, 64.46, 1187, 63.023, 61.5812], [64.39, 64.91, 64.17, 64.31, 1033, 63.156, 61.6722],
      [64.32, 65.11, 64.06, 64.9, 1797, 63.3305, 61.7742], [64.78, 65.31, 64.44, 64.85, 1216, 63.4865, 61.8736], [64.72, 65.36, 64.38, 65.19, 1131, 63.6665, 61.9782],
      [65.26, 65.58, 64.57, 64.78, 1659, 63.8025, 62.073], [64.74, 65.06, 64.08, 64.48, 1549, 63.9165, 62.1602], [64.48, 64.76, 64.01, 64.6, 1363, 64.0295, 62.2482],
      [64.68, 65.12, 64.13, 64.55, 1620, 64.107, 62.3336], [64.7, 65.14, 64.02, 64.47, 1448, 64.173, 62.4158], [64.36, 64.57, 63.74, 64.28, 1555, 64.222, 62.4926],
      [64.41, 64.92, 63.22, 63.39, 1352, 64.234, 62.55], [63.47, 63.59, 62.74, 62.85, 1769, 64.193, 62.595], [62.77, 63.08, 62.47, 62.63, 1032, 64.1305, 62.6348],
      [62.62, 62.83, 62.11, 62.65, 1289, 64.07, 62.674], [62.69, 63.05, 62.28, 62.64, 1371, 64.0105, 62.7122], [62.5, 63.02, 62.05, 62.77, 1554, 63.9745, 62.752],
      [62.74, 63.08, 62.17, 62.29, 1403, 63.91, 62.7814], [62.27, 62.52, 61.69, 62.08, 1146, 63.827, 62.8056], [62.22, 62.67, 61.92, 62.11, 1363, 63.714, 62.8296],
      [62.25, 62.62, 61.18, 61.59, 1265, 63.5705, 62.8422], [61.49, 61.64, 60.94, 61.09, 1480, 63.4095, 62.844], [60.96, 61.88, 60.64, 61.41, 1528, 63.235, 62.853],
      [61.47, 61.87, 60.98, 61.51, 1564, 63.068, 62.86], [61.6, 61.77, 60.58, 60.86, 1736, 62.8515, 62.8516], [60.75, 61.41, 60.56, 61.1, 1408, 62.6675, 62.854],
      [61.14, 61.43, 60.51, 61, 1148, 62.4935, 62.8558], [60.98, 61.88, 60.87, 61.48, 1364, 62.3375, 62.869], [61.57, 62.1, 61.34, 61.45, 1346, 62.1825, 62.883],
      [61.3, 62.19, 60.96, 61.76, 1245, 62.047, 62.8958], [61.66, 62.05, 61.53, 61.93, 1707, 61.9295, 62.9092], [61.82, 63.35, 61.55, 63.16, 2034, 61.918, 62.9394],
    ],
    said: {
      state: 'found',
      pattern: 'first_close_above_average',
      through: 5,
      latest: { close: { value: 63.16, text: '$63.16' }, sma20: { value: 61.918, text: '$61.92' }, sma50: { value: 62.9394, text: '$62.94' } },
      tiles: { stop: '1.9% below the close', target: '2.8% above the close', ratio: 'The target is 1.4 times as far as the stop.' },
      levels: { high20: { value: 64.92, text: '$64.92', day: 'example-040' }, stop: { value: 61.9301, text: '$61.93' }, target: { value: 64.92, text: '$64.92' } },
      fund: { moves: { from: 'example-040', to: 'example-060' } },
      steps: [
        { number: 1, check: 'prior_close_at_or_under_average', heading: 'It was under its 50-day average', holds: true, day: 'example-059', line: 'On day 59 it closed at $61.93, at or under the average ($62.91).' },
        { number: 2, check: 'ahead_of_sector_fund', heading: 'It beats its sector', holds: true, day: 'example-060', line: 'Over 20 sessions it moved -0.36%. Its sector fund moved -2.66%.' },
        { number: 3, check: 'close_above_average', heading: 'It closed back above', holds: true, day: 'example-060', line: 'On day 60 it closed at $63.16, above the average ($62.94).' },
        { number: 4, check: 'cover', heading: 'It adds a sector you do not cover', holds: true, day: 'example-060', line: 'Your plans do not cover Materials.' },
        { number: 5, check: 'levels', heading: 'That sets the stop and the target', holds: true, day: 'example-060', line: 'Stop $61.93: the average less one usual day\'s range. Target $64.92: the 20-session high.' },
      ],
    },
  },
  // </answers>
});

const nameOf = (at) => `example-${String(at + 1).padStart(3, '0')}`;

/** The example of an archetype, in the shape of the server's own picture; null for one that has none. */
export function exampleOf(codeId) {
  if (!Object.hasOwn(MADE, codeId ?? '')) return null;
  const { days, said } = MADE[codeId];
  return {
    ...said,
    candles: { days: days.map(([open, high, low, close, volume], at) => ({ date: nameOf(at), open, high, low, close, volume })) },
    averages: days.map((day, at) => ({ date: nameOf(at), sma20: day[5], sma50: day[6] })),
  };
}

/** A day of a chart in words: "day 12" for an example's, the hub's own words for a market date. */
export function chartDay(date) {
  const at = /^example-(\d{3})$/.exec(date);
  return at ? GUIDE_COPY.example.day(Number(at[1])) : formatHubMarketDate(date);
}
