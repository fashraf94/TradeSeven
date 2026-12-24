// src/components/CommandCenter/hub/planPlayModel.test.js
//
// The plan page, session 1 — THE PLAY, moment by moment, over every example the server's own functions made. What the go of 23 Dec 2026
// fixes: the picture's own order, no step before its own candle is on the chart, steps 1 to `through` and no further.

import { describe, expect, it } from 'vitest';
import { pictures as ANSWERS } from '../__fixtures__/planPageAnswers.json';
import { CANDLE_MS, STEP_MS, frameAt, momentOf, playOf } from './planPlayModel';

const PLAYS = Object.entries(ANSWERS).filter(([, picture]) => picture.pattern);
const moments = (play) => Array.from({ length: Math.ceil(play.end / 15) + 3 }, (_, i) => i * 15);
/** What lights, in order, with how many days are on the chart as it does. */
const told = (name) => { const play = playOf(ANSWERS[name]); return play.lights.map((light) => [light.number, frameAt(play, light.start).shown]); };

describe('whether there is a play', () => {
  it('`pattern` decides, never `state`: both of the "nothing yet" and "not judged" that play do', () => {
    expect(PLAYS.map(([, picture]) => picture.state).filter((state, at, all) => all.indexOf(state) === at).sort()).toEqual(['found', 'not_judged', 'nothing_yet', 'waiting']);
    for (const [name, picture] of Object.entries(ANSWERS)) expect(playOf(picture) !== null, name).toBe(Boolean(picture.pattern));
  });
  it('none without a picture, its steps or how far they go', () => {
    const picture = ANSWERS.T1;
    for (const none of [null, undefined, { ...picture, pattern: null }, { ...picture, steps: [] }, { ...picture, steps: null }, { ...picture, through: 0 }, { ...picture, through: null }]) expect(playOf(none)).toBeNull();
  });
});

describe.each(PLAYS)('%s', (_, picture) => {
  const play = playOf(picture);
  const { days } = picture.candles;

  it('steps 1 to `through`, in the picture\'s own order, and no other', () => {
    expect(play.lights.map((light) => light.number)).toEqual(picture.steps.slice(0, picture.through).map((step) => step.number));
    for (let i = 1; i < play.lights.length; i += 1) expect(play.lights[i].start).toBeGreaterThanOrEqual(play.lights[i - 1].start + STEP_MS);
  });
  it('at every moment: a step is lit only when the candle of its own day is on the chart, and one without a day only when every candle is', () => {
    let before = { shown: 0, lit: -1, fill: 0 };
    for (const t of moments(play)) {
      const now = frameAt(play, t);
      if (now.lit >= 0) {
        const { day } = picture.steps[now.lit];
        const at = days.findIndex((d) => d.date === day);
        expect(now.shown).toBeGreaterThanOrEqual(at < 0 ? days.length : at + 1);
      }
      // Whole candles, never fewer than before; a step never goes back; the bar never either.
      expect(Number.isInteger(now.shown)).toBe(true);
      expect(now.shown).toBeGreaterThanOrEqual(before.shown);
      expect(now.lit).toBeGreaterThanOrEqual(before.lit);
      expect(now.fill).toBeGreaterThanOrEqual(before.fill - 1e-9);
      before = now;
    }
    expect([before.shown, before.lit, before.ended]).toEqual([days.length, picture.through - 1, true]);
    // The bar goes to its end only when every step played.
    expect(before.fill).toBeCloseTo(picture.through === picture.steps.length ? 1 : (picture.through - 0.5) / picture.steps.length, 6);
  });
  it('a step\'s moment is when it lights', () => {
    play.lights.forEach((light, at) => { expect(frameAt(play, momentOf(play, at)).lit).toBe(at); expect(frameAt(play, momentOf(play, at) - 1).lit).toBe(at - 1); });
  });
});

describe('what each pattern\'s play is', () => {
  it('a Diversifier: the candles to the day before the last, step 1, the last candle, the rest', () => {
    expect(told('naturalTurn')).toEqual([[1, 59], [2, 60], [3, 60], [4, 60], [5, 60]]);
  });
  it('a pullback: every candle, then the steps; the third points back to the dip without a candle going', () => {
    expect(told('naturalPullback')).toEqual([[1, 60], [2, 60], [3, 60], [4, 60], [5, 60], [6, 60]]);
    expect(ANSWERS.naturalPullback.steps[2].day).toBe('2026-12-18');
  });
  it('a breakout: every candle, then the steps; the last has no day and still waits its turn', () => {
    expect(told('naturalBreakout').map(([n]) => n)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(ANSWERS.naturalBreakout.steps[5].day).toBeNull();
  });
  it('a pattern the screen has never heard of plays by its days alone', () => {
    const { days } = ANSWERS.T1.candles;
    const step = (number, day, holds) => ({ number, check: `made_up_${number}`, heading: `Made up ${number}`, holds, day, line: null });
    const made = { ...ANSWERS.T1, pattern: 'made_up', through: 3, steps: [step(1, days[9].date, true), step(2, days[29].date, false), step(3, days[4].date, null), step(4, null, null)] };
    const play = playOf(made);
    expect(play.lights.map((light) => [light.number, frameAt(play, light.start).shown])).toEqual([[1, 10], [2, 30], [3, 30]]);
    expect(play.lights[0].start).toBe(10 * CANDLE_MS);
    // What is left of the days comes on after the last step it reaches.
    expect(frameAt(play, play.end)).toMatchObject({ shown: 60, lit: 2, ended: true });
    expect(play.end).toBe(60 * CANDLE_MS + 3 * STEP_MS);
  });
  it('before the start and after the end is the start and the end', () => {
    const play = playOf(ANSWERS.D1);
    expect(frameAt(play, -5)).toEqual(frameAt(play, 0));
    expect(frameAt(play, play.end * 3)).toEqual(frameAt(play, play.end));
  });
});
