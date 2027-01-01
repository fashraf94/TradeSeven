// src/flagship/coaches.test.js
//
// The six coaches are the app's own six archetypes, so their names, the three
// pushes, the habits and the pairs of habits that never run together have to
// be the app's too. coaches.js writes them out by hand (the tables take no new
// importers, the archetype spec §2.3); this file reads both and fails the day one of
// them drifts.

import { describe, expect, it } from 'vitest';
import { ARCHETYPE_KEYS, findEquipConflicts, isValidAdjustmentId } from '../data/archetypeAdjustments.js';
import { ARCHETYPE_DISPLAY_NAMES } from '../data/archetypeDisplay.js';
import { LEAN_DISPLAY_NAMES, TEMPO_POSITIONS } from '../data/characterLeanPresentation.js';
import { COACHES, HABITS_AT_ONCE, PUSHES, coachOf, withHabit } from './coaches.js';
import { STYLE_BY_PUSH } from './rules.js';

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
