// src/config/plainLinesFlags.test.js
//
// Plain plan ideas, Part B: THE SWITCH'S PIN (BUILD_RULES section 2; the planCheckFlags.test.js precedent): one pin, a
// Pinned-by pointer the flag-pin guard keeps honest, and a DARK_BY_DESIGN registration a deliberate flip drops in the
// same commit.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { PLAIN_LINES_ENABLED } from './plainLinesFlags.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(path.join(HERE, f), 'utf8').replace(/\r\n/g, '\n');

describe('PLAIN_LINES_ENABLED: the pin (BUILD_RULES section 2)', () => {
  it('ships OFF: the call spends a player\'s money, a player reads what it writes, and the exam\'s owner has not read its lines', () => {
    // THE ROW A FLIP MOVES, in the flip commit itself.
    expect(PLAIN_LINES_ENABLED).toBe(false);
  });
  it('is a plain boolean export the flag-pin guard can scan, with a Pinned-by pointer naming this file', () => {
    const src = read('plainLinesFlags.js');
    expect(src).toMatch(/^export const PLAIN_LINES_ENABLED = (true|false);$/m);
    const idx = src.indexOf('export const PLAIN_LINES_ENABLED = ');
    expect(src.slice(0, idx).split('\n').slice(-2).join('\n')).toMatch(/Pinned by: plainLinesFlags\.test\.js, plainLines\.dark\.test\.js/);
  });
  it('its module is registered with the guard, and the flag is registered as dark by design', () => {
    const guard = read('flagPinGuard.test.js');
    expect(guard).toMatch(/'src\/config\/plainLinesFlags\.js'/);
    expect(guard).toMatch(/^ {2}PLAIN_LINES_ENABLED:$/m);
  });
  it('the module has no imports and this one export, and the flag is not a line in featureFlags.js', async () => {
    expect(read('plainLinesFlags.js')).not.toMatch(/^import /m);
    expect(read('featureFlags.js')).not.toMatch(/PLAIN_LINES/);
    expect(Object.keys(await import('./plainLinesFlags.js'))).toEqual(['PLAIN_LINES_ENABLED']);
  });
  it('the gate reads it at call time: anything but a literal true is off', async () => {
    const { plainLinesFlagOn } = await import('../../api/_utils/plainLines/gate.js');
    expect(plainLinesFlagOn()).toBe(PLAIN_LINES_ENABLED);
    const gate = readFileSync(path.join(HERE, '..', '..', 'api', '_utils', 'plainLines', 'gate.js'), 'utf8');
    expect(gate).toMatch(/return PLAIN_LINES_ENABLED === true;/);
  });
});
