// api/_utils/planPicture/guideExamples.test.js
//
// The onboarding guide, session 2 (the go of 24 Dec 2026; the report's ruling 17) — THE EXAMPLE A PLAYER WATCHES DURING THE WAIT IS WHAT
// THIS FOLDER'S READER ANSWERS. Its sixty days are made up, and they are the approved mockup's own. Everything said about them is not: the
// averages, the steps and their sentences, the stop and the target. The screen ships them as data (src/components/CommandCenter/hub/
// guideExamples.js), and this file asks the reader again for the same sixty days, as the route asks, and compares.
//
// WHAT IS CHANGED ON THE WAY, and nothing else (`shipped` below): the days lose their dates, so the example never grows old. The twelfth is
// `example-012`, and a sentence that names its own step's day says "day 59". A field no screen of the example draws is left out.
//
// TO THE READER each is a listed stock, because a row needs one: its answer names no stock, and the screen says "An example stock". The
// seventy days before the sixty are only there for the averages and for the split check, in straight lines, and are never shipped.
//
//   Write the answers again after a change that is meant:  WRITE_GUIDE_EXAMPLES=1 npx vitest run api/_utils/planPicture/guideExamples.test.js
//
// It sits in this folder because nothing outside may import the reader (planPictureImportGuard.test.js).

import { describe, expect, it, vi } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

vi.mock('./mode.js', () => ({ PLAN_PICTURE_MODE: 'on', planPictureIsOn: () => true }));

import { readPlan } from '../ideaPlans/store.js';
import { playerAnswerOf } from '../invitedPlayers/playerView.js';
import { readOwnedSession } from '../sharedResearch/store.js';
import { EXAMPLE_AVERAGE, exampleOf } from '../../../src/components/CommandCenter/hub/guideExamples.js';
import { GUIDE_ARCHETYPES } from '../../../src/components/CommandCenter/hub/guideModel.js';
import { pictureAnswerOf } from './answer.js';
import { dayText } from './source.js';
import { PLAYER, S, docsOf, keptBars, makeScanDb, planOn } from './__fixtures__/worlds.js';

const FILE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'src', 'components', 'CommandCenter', 'hub', 'guideExamples.js');

/** A listed stock to stand in for each, the way its seventy days before went, and its sector fund's: `[day, close]`, straight between two. */
const STANDS_IN = {
  momentum_chaser: { family: 'tf1', symbol: 'AAPL', before: [[0, 39.4], [21, 40], [38, 40.2], [44, 41.2], [52, 41.4], [60, 41.9], [69, 42.4]], fund: [[0, 205], [129, 226]] },
  diversifier: { family: 'dv1', symbol: 'LIN', before: [[0, 57], [21, 57.9], [30, 58.3], [38, 59.3], [50, 59.8], [60, 60.6], [69, 61]], fund: [[0, 212], [60, 221], [109, 231], [129, 224.85]] },
};

const cents = (v) => Number(v.toFixed(2));
function along(path, at) {
  const k = path.findIndex(([day]) => day >= at);
  if (k <= 0) return path[0][1];
  const [[from, a], [to, b]] = [path[k - 1], path[k]];
  return a + ((b - a) * (at - from)) / (to - from);
}
/** Daily bars up to S: along `path`, and the example's own days at the end of them. */
function barsOf(path, days = []) {
  const straight = path[path.length - 1][0] + 1;
  const n = straight + days.length;
  return keptBars(S, {
    n,
    patch: (bars) => bars.forEach((bar, back) => {
      const at = n - 1 - back;
      const close = cents(along(path, at));
      const { date, ...day } = at < straight ? { open: close, high: cents(close + 0.4), low: cents(close - 0.4), close, volume: 1500 } : days[at - straight];
      Object.assign(bar, day, { adjustedClose: day.close });
    }),
  });
}

/** The reader's answer for one example's days, as the route gives it to an invited player who follows the plan. The player's agent has this
 *  archetype by name, so an answer with a pattern says the plan page has one for it. */
async function answered(codeId) {
  const { family, symbol, before, fund } = STANDS_IN[codeId];
  const db = makeScanDb({ ...docsOf({ family, symbol, bars: barsOf(before, exampleOf(codeId).candles.days), fund: barsOf(fund) }, { archetype: codeId }), 'ideaPlans/plan-1': planOn(symbol) });
  const answer = await pictureAnswerOf(() => db, {
    uid: PLAYER, id: 'plan-1', admitted: true,
    readPlan: (planId) => readPlan(db, { uid: PLAYER, planId }),
    readForm: (sessionId) => readOwnedSession(db, { uid: PLAYER, sessionId }),
  });
  return { code: answer.code, picture: JSON.parse(JSON.stringify(playerAnswerOf(answer))).picture };
}

const only = (from, keys) => Object.fromEntries(keys.map((key) => [key, from[key]]));
/** What the screen ships of that answer (see the header). */
function shipped(picture) {
  const dates = picture.candles.days.map((day) => day.date);
  const at = (date) => `example-${String(dates.indexOf(date) + 1).padStart(3, '0')}`;
  const { high20, stop, target } = picture.levels;
  return {
    ...only(picture, ['state', 'pattern', 'through', 'latest', 'tiles']),
    levels: { high20: { ...high20, day: at(high20.day) }, stop: only(stop, ['value', 'text']), target: only(target, ['value', 'text']) },
    fund: { moves: { from: at(picture.fund.moves.from), to: at(picture.fund.moves.to) } },
    steps: picture.steps.map((step) => ({
      ...only(step, ['number', 'check', 'heading', 'holds']), day: at(step.day),
      line: step.line.replaceAll(dayText(step.day), `day ${dates.indexOf(step.day) + 1}`),
    })),
    candles: { days: picture.candles.days.map((day) => ({ ...day, date: at(day.date) })) },
    averages: picture.averages.map((day) => ({ ...day, date: at(day.date) })),
  };
}

const CODES = Object.keys(STANDS_IN);
const made = {};
const codes = {};
for (const codeId of CODES) ({ code: codes[codeId], picture: made[codeId] } = await answered(codeId));

/** A value as the file writes one: single quotes, and a name without any where it needs none. */
function js(value) {
  if (Array.isArray(value)) return `[${value.map(js).join(', ')}]`;
  if (value !== null && typeof value === 'object') return `{ ${Object.entries(value).map(([key, v]) => `${/^\w+$/.test(key) ? key : js(key)}: ${js(v)}`).join(', ')} }`;
  return typeof value === 'string' ? `'${value.replace(/[\\']/g, '\\$&')}'` : JSON.stringify(value);
}
/** The file's own table, written from the answers: three days to a line. */
function tableOf() {
  return CODES.map((codeId) => {
    const { candles, averages, ...said } = shipped(made[codeId]);
    const days = candles.days.map((day, at) => js([day.open, day.high, day.low, day.close, day.volume, averages[at].sma20, averages[at].sma50]));
    const rows = Array.from({ length: Math.ceil(days.length / 3) }, (_, row) => `      ${days.slice(row * 3, row * 3 + 3).join(', ')},`);
    const words = Object.entries(said).map(([key, value]) => (key === 'steps'
      ? `      steps: [\n${value.map((step) => `        ${js(step)},`).join('\n')}\n      ],`
      : `      ${key}: ${js(value)},`));
    return `  ${codeId}: {\n    days: [\n${rows.join('\n')}\n    ],\n    said: {\n${words.join('\n')}\n    },\n  },`;
  }).join('\n');
}
/** The file in three: what is before its table, the table, and what is after it. */
function partsOfFile() {
  const text = readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
  const [open, close] = ['  // <answers>\n', '  // </answers>'];
  const [from, to] = [text.indexOf(open) + open.length, text.indexOf(close)];
  return [text.slice(0, from), text.slice(from, to), text.slice(to)];
}
if (process.env.WRITE_GUIDE_EXAMPLES === '1') {
  const [before, , after] = partsOfFile();
  writeFileSync(FILE, `${before}${tableOf()}\n${after}`);
}

describe('the example of the wait', () => {
  it('is there for each archetype the guide offers, and for no other', () => {
    expect([...CODES].sort()).toEqual([...GUIDE_ARCHETYPES].sort());
    for (const codeId of ['contrarian', 'degen', 'analyst', 'guardian', 'toString', null, undefined]) expect(exampleOf(codeId), String(codeId)).toBe(null);
  });
  it('the plan page\'s reader has a pattern for each of them, and answers without a fault', () => {
    expect(codes).toEqual(Object.fromEntries(CODES.map((codeId) => [codeId, null])));
    expect(CODES.map((codeId) => made[codeId]?.state)).toEqual(CODES.map(() => 'found'));
  });
  it.each(CODES)('%s: it is the reader\'s own answer for its days, with "day 12" where a date was', (codeId) => {
    expect(exampleOf(codeId)).toEqual(shipped(made[codeId]));
  });
  // The guard of the hub's words reads the whole file but for this table (hubCopy.guard.test.js), so what stands in it is the reader's to the letter.
  it('the table is written from those answers, and nothing in it was typed by hand', () => {
    const [before, table, after] = partsOfFile();
    expect(table).toBe(`${tableOf()}\n`);
    for (const rest of [before, after]) expect(rest.match(/<\/?answers>/g)).toHaveLength(1);
  });
  it('each is a whole pattern: found, played to its last step, every step holding, with a stop and a target at the end', () => {
    expect(CODES.map((codeId) => { const p = made[codeId]; return [codeId, p.state, p.pattern, p.through, p.steps.length, p.steps.every((s) => s.holds === true), p.levels.stop.value !== null, p.levels.target.value !== null]; }).sort()).toEqual([
      ['diversifier', 'found', 'first_close_above_average', 5, 5, true, true, true],
      ['momentum_chaser', 'found', 'pullback_resume', 6, 6, true, true, true],
    ]);
  });
  it('the approved sentence before it names the average the reader names', () => {
    expect(made.diversifier.steps[0].heading).toBe(`It was under its ${EXAMPLE_AVERAGE}-day average`);
  });
  it.each(CODES)('%s: nothing in it is a date, a weekday, a month or a real stock\'s name', (codeId) => {
    const words = JSON.stringify(exampleOf(codeId));
    expect(words).not.toMatch(/\d{4}-\d{2}|\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/);
    // the stand-in, and every sector fund: the answer held the fund's
    expect(words).not.toMatch(/\b(?:AAPL|LIN|XL[A-Z]+)\b/);
    expect(JSON.stringify(made[codeId])).toMatch(/\bXL[KB]\b/);
  });
});
