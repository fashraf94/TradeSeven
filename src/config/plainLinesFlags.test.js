// src/config/plainLinesFlags.test.js
//
// Plain plan ideas, Part B: THE SWITCH'S PIN (BUILD_RULES section 2). PLAIN_LINES_MODE is a WORD OF THREE ('off',
// 'question', 'both'), so the flag-pin guard, which reads true/false constants named *_ENABLED, cannot see it, and its
// DARK_BY_DESIGN list cannot hold it (that list refuses any key it cannot see). It is pinned here and in
// plainLines.dark.test.js, and noted in the guard's list: the ANTICIPATION_THRESHOLD_LINT_MODE precedent.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { PLAIN_LINES_MODE } from './plainLinesFlags.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(path.join(HERE, f), 'utf8').replace(/\r\n/g, '\n');

describe('PLAIN_LINES_MODE: the pin (BUILD_RULES section 2)', () => {
  it('ships OFF: the call spends a player\'s money, a player reads what it writes, and the exam\'s owner has not passed its lines', () => {
    // THE ROW A FLIP MOVES, in the flip commit itself.
    expect(PLAIN_LINES_MODE).toBe('off');
  });
  it('is written as one of its three words on one line, with a Pinned-by pointer naming this file and the dark one', () => {
    const src = read('plainLinesFlags.js');
    expect(src).toMatch(/^export const PLAIN_LINES_MODE = '(off|question|both)';$/m);
    const idx = src.indexOf('export const PLAIN_LINES_MODE = ');
    expect(src.slice(0, idx).split('\n').slice(-2).join('\n')).toMatch(/Pinned by: plainLinesFlags\.test\.js, plainLines\.dark\.test\.js/);
  });
  it('the flag-pin guard cannot hold it, and carries a note of it instead: no key, no registered module, the note with where its pins are', () => {
    const guard = read('flagPinGuard.test.js');
    expect(guard).not.toMatch(/^ {2}PLAIN_LINES_\w+:/m);
    expect(guard).not.toMatch(/'src\/config\/plainLinesFlags\.js',/);
    expect(guard).toMatch(/^ {2}\/\/ PLAIN_LINES_MODE intentionally ABSENT[\s\S]{0,900}plainLinesFlags\.test\.js/m);
  });
  it('the module has no imports and this one export, and the switch is not a line in featureFlags.js', async () => {
    expect(read('plainLinesFlags.js')).not.toMatch(/^import /m);
    expect(read('featureFlags.js')).not.toMatch(/PLAIN_LINES/);
    expect(Object.keys(await import('./plainLinesFlags.js'))).toEqual(['PLAIN_LINES_MODE']);
  });
  it('the old name is gone from every file that could read it', () => {
    for (const file of ['plainLinesFlags.js', '../../api/_utils/plainLines/gate.js', '../../api/forge/shared-research.js', '../../api/_utils/directionPlans/tab.js', '../../api/_utils/directionPlans/pageCheckDay.js', '../../api/_utils/ideaPlans/model.js']) {
      expect(read(file), file).not.toMatch(/PLAIN_LINES_ENABLED|plainLinesFlagOn/);
    }
  });
});

describe('THE GATE\'S TWO ANSWERS (api/_utils/plainLines/gate.js): plain questions, and plain tests', () => {
  afterEach(() => { vi.doUnmock('./plainLinesFlags.js'); vi.resetModules(); });
  /** The gate's two answers with the switch at a value, or with a module that throws when it is read. */
  const answersAt = async (value) => {
    vi.resetModules();
    vi.doMock('./plainLinesFlags.js', () => ({ get PLAIN_LINES_MODE() { if (value instanceof Error) throw value; return value; } }));
    const { plainQuestionsOn, plainTestsOn } = await import('../../api/_utils/plainLines/gate.js');
    return [plainQuestionsOn(), plainTestsOn()];
  };
  it('the shipped value: neither is on', async () => {
    const { plainQuestionsOn, plainTestsOn } = await import('../../api/_utils/plainLines/gate.js');
    expect([plainQuestionsOn(), plainTestsOn()]).toEqual([false, false]);
  });
  it.each([
    ['off', [false, false]],
    ['question', [true, false]],
    ['both', [true, true]],
  ])('at \'%s\'', async (value, answers) => {
    expect(await answersAt(value)).toEqual(answers);
  });
  it.each([
    ['a word it does not know', 'test'], ['another', 'on'], ['the old switch\'s true', true], ['true, as a word', 'true'], ['one of the words in capitals', 'BOTH'], ['a word with a space', 'both '],
    ['a list that holds the word', ['both']], ['one', 1], ['nothing', undefined], ['null', null], ['an empty text', ''],
  ])('ANYTHING ELSE READS AS OFF: %s', async (_name, value) => {
    expect(await answersAt(value)).toEqual([false, false]);
  });
  it('a switch that cannot be read is off', async () => {
    expect(await answersAt(new Error('a made-up failure'))).toEqual([false, false]);
  });
});
