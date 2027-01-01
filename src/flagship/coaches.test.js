// src/flagship/coaches.test.js
//
// The six coaches are the app's own six archetypes, so their names, the three
// pushes, the habits and the pairs of habits that never run together have to
// be the app's too. coaches.js writes them out by hand (the tables take no new
// importers, the archetype spec §2.3); this file reads both and fails the day one of
// them drifts.

import { describe, expect, it } from 'vitest';
import { ARCHETYPE_KEYS, findEquipConflicts, getCanonicalText, isValidAdjustmentId } from '../data/archetypeAdjustments.js';
import { ARCHETYPE_DISPLAY_NAMES } from '../data/archetypeDisplay.js';
import { LEAN_DISPLAY_NAMES, TEMPO_MEANING, TEMPO_POSITIONS } from '../data/characterLeanPresentation.js';
import { COACHES, HABITS_AT_ONCE, PUSHES, coachOf, withHabit } from './coaches.js';
import { STYLE_BY_PUSH } from './rules.js';
import { coachScore } from './sample/opinions.js';
import { SLATE } from './sample/slate.js';

describe('the coaches are the app\'s own', () => {
  it('has all six archetypes, under the names the app shows', () => {
    expect(Object.fromEntries(COACHES.map((c) => [c.id, c.name]))).toEqual(ARCHETYPE_DISPLAY_NAMES);
    expect(COACHES.map((c) => c.id).sort()).toEqual([...ARCHETYPE_KEYS].sort());
  });

  it('pushes the way the app names it, and every push starts a plan of its own', () => {
    expect(PUSHES.map((p) => [p.id, p.name])).toEqual(TEMPO_POSITIONS.map((t) => [t.id, t.label]));
    expect(new Set(PUSHES.map((p) => STYLE_BY_PUSH[p.id])).size).toBe(PUSHES.length);
    for (const c of COACHES) expect(Object.keys(c.push), c.id).toEqual(PUSHES.map((p) => p.id));
  });

  it.each(COACHES.map((c) => [c.name, c]))('%s: every habit is one of its own, by the app\'s name', (_name, { id, habits }) => {
    for (const habit of habits) {
      expect(isValidAdjustmentId(id, habit.id), habit.id).toBe(true);
      expect(habit.name).toBe(LEAN_DISPLAY_NAMES[habit.id]);
    }
    expect(new Set(habits.map((h) => h.id)).size).toBe(habits.length);
  });

  it.each(COACHES.map((c) => [c.name, c]))('%s: the opposites are the ones the app refuses to run together', (_name, { id, habits, opposites, starts }) => {
    const refused = new Set(habits.flatMap((h) => findEquipConflicts(id, h.id, habits.map((x) => x.id))));
    expect([...opposites].sort()).toEqual([...refused].sort());
    expect(starts).toHaveLength(HABITS_AT_ONCE);
    expect(starts.filter((h) => opposites.includes(h)).length).toBeLessThan(2);
  });
});

describe('the game\'s own lines say what the app says', () => {
  /** A few words of the app's sentence on a habit, and a few of the game's line on it. A line that stands under the wrong habit has neither. */
  const ABOUT = {
    'TF-04': ['more room', 'more room'], 'TF-02': ['stronger confirmation', 'stronger proof'], 'TF-01': ['over extended / late-stage', 'over late ones'], 'TF-03': ['strongest sector', 'leading group'],
    'CN-05': ['Take profit', 'Takes the bounce'], 'CN-02': ['clearer technical turn', 'until it turns'], 'CN-04': ['most out-of-favor', 'deepest drops'], 'CN-06': ['stronger fundamental reason', 'good businesses'],
    'DV-02': ['more sectors', 'more groups'], 'DV-07': ['under-represented', 'what the team lacks'], 'DV-04': ['more equal', 'evenly'], 'DV-05': ['let a winner run', 'one winner run'],
    'SP-04': ['into fewer', 'Fewer, bigger'], 'SP-07': ['trigger before', 'spark first'], 'SP-02': ['not top decile', 'Skips the very wildest'], 'SP-05': ['diversify the chaos', 'Spreads the chaos'],
    'FI-01': ['Raise the quality bar', 'Raises the bar'], 'FI-03': ['longer before', 'more time'], 'FI-02': ['cleaner technical setup', 'the chart to agree'], 'FI-04': ['sooner', 'Moves on'],
    'CP-02': ['volatility ceiling', 'swing limit'], 'CP-01': ['Raise the quality bar', 'Raises the bar'], 'CP-05': ['a touch sooner', 'a touch sooner'], 'CP-04': ['more patience', 'More patience'],
  };
  /** The same for the two ends of a coach's push. The app tells them apart for four of the six. */
  const ENDS = {
    momentum_chaser: { measured: ['prove itself first', 'prove itself first'], aggressive: ['younger moves', 'younger moves'] },
    contrarian: { measured: ['waits for the reversal', 'Waits for the turn'], aggressive: ['earlier and harder', 'earlier and harder'] },
    diversifier: { measured: ['lets the spread sit', 'Lets the spread sit'], aggressive: ['rebalances more', 'Rebalances more'] },
    analyst: { measured: ['waits for a deeper discount', 'Waits for a better price'], aggressive: ['conviction sooner', 'conviction sooner'] },
  };

  it('on every habit', () => {
    expect(COACHES.flatMap((c) => c.habits.map((h) => h.id)).sort()).toEqual(Object.keys(ABOUT).sort());
    for (const { id, habits } of COACHES) for (const habit of habits) {
      expect(getCanonicalText(id, habit.id), habit.id).toContain(ABOUT[habit.id][0]);
      expect(habit.line, habit.id).toContain(ABOUT[habit.id][1]);
    }
  });

  it('on both ends of a push', () => {
    for (const [id, ends] of Object.entries(ENDS)) {
      const [aggressive, measured] = TEMPO_MEANING[id].split('at Measured');
      expect([aggressive, measured, coachOf(id).push.aggressive, coachOf(id).push.measured].map((text, k) => text.includes([...['aggressive', 'measured'].map((end) => ends[end][0]), ...['aggressive', 'measured'].map((end) => ends[end][1])][k])), id).toEqual([true, true, true, true]);
    }
  });

  it('and where the app does not tell them apart, what the push does in the sample: how much more a stock is wanted that moves 3% a day or more', () => {
    const wants = (coach, push, wild) => { const scores = SLATE.filter((s) => s.normalDayPct >= 3 === wild).map((s) => coachScore(s.symbol, { coach, push, habits: coachOf(coach).starts }, [])); return scores.reduce((a, b) => a + b, 0) / scores.length; };
    const reach = (coach, push) => wants(coach, push, true) - wants(coach, push, false);
    for (const [id, measured, aggressive] of [['degen', /one eye on the exit/, /wildest/], ['guardian', /calmest/, /more reach/]]) {
      expect(ENDS[id]).toBeUndefined();
      expect(reach(id, 'aggressive'), id).toBeGreaterThan(reach(id, 'measured') + 2);
      expect(coachOf(id).push).toMatchObject({ measured: expect.stringMatching(measured), aggressive: expect.stringMatching(aggressive) });
    }
  });
});

describe('picking habits', () => {
  const speculator = (habits) => ({ coach: 'degen', habits });

  it('turns one off, and back on', () => {
    expect(withHabit(speculator(['SP-04', 'SP-07']), 'SP-04')).toEqual(['SP-07']);
    expect(withHabit(speculator(['SP-07']), 'SP-04')).toEqual(['SP-07', 'SP-04']);
    expect(withHabit(speculator([]), 'SP-04')).toEqual(['SP-04']);
  });

  it('drops the one picked longest ago for a third one', () => {
    expect(withHabit(speculator(['SP-04', 'SP-07']), 'SP-02')).toEqual(['SP-07', 'SP-02']);
  });

  it('drops the opposite instead when the new one has it on', () => {
    expect(withHabit(speculator(['SP-07', 'SP-04']), 'SP-05')).toEqual(['SP-07', 'SP-05']);
    expect(withHabit(speculator(['SP-05', 'SP-07']), 'SP-04')).toEqual(['SP-04', 'SP-07']);
  });

  it('never leaves two that the app would refuse, whatever is tapped', () => {
    for (const { id, habits, starts } of COACHES) {
      let on = starts;
      for (let n = 0; n < 60; n += 1) {
        on = withHabit({ coach: id, habits: on }, habits[(n * 7 + Math.floor(n / 3)) % habits.length].id);
        expect(on.length).toBeLessThanOrEqual(HABITS_AT_ONCE);
        for (const h of on) expect(findEquipConflicts(id, h, on), `${id} ${on}`).toEqual([]);
      }
    }
  });

  it('knows nobody else', () => { expect(coachOf('somebody')).toBeNull(); });
});
