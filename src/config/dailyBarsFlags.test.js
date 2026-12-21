// src/config/dailyBarsFlags.test.js
//
// Beta task 5.1 — THE NIGHTLY PRICES' FLAG PIN (BUILD_RULES §2; the setupMenuLabelsFlags.test.js precedent): one pin,
// a Pinned-by pointer the flag-pin guard keeps honest, and a DARK_BY_DESIGN registration a deliberate flip drops in
// the same commit.
//
// DAILY_BARS_ENABLED is TRUE (the flip pull request, after the founder's rulings of 21 Dec 2026; built dark from 16 Dec
// 2026): the first row is `true`, the registration row says the flag is no longer dark by design (`.not.toMatch`), and
// the DARK_BY_DESIGN entry is dropped, in one commit. Turning it off moves all three back in one commit.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { DAILY_BARS_ENABLED } from './dailyBarsFlags.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(path.join(HERE, 'dailyBarsFlags.js'), 'utf8').replace(/\r\n/g, '\n');
const GUARD = readFileSync(path.join(HERE, 'flagPinGuard.test.js'), 'utf8').replace(/\r\n/g, '\n');
const FEATURE_FLAGS = readFileSync(path.join(HERE, 'featureFlags.js'), 'utf8');

describe('DAILY_BARS_ENABLED — the pin (BUILD_RULES §2)', () => {
  it('is LIVE: DAILY_BARS_ENABLED is true', () => {
    // THE ROW THAT MOVED WITH THE FLIP, in the founder's flip commit itself.
    expect(DAILY_BARS_ENABLED).toBe(true);
  });
  it('is a plain boolean export the flag-pin guard can scan, with a Pinned-by pointer naming this file', () => {
    expect(SRC).toMatch(/^export const DAILY_BARS_ENABLED = (true|false);$/m);
    const idx = SRC.indexOf('export const DAILY_BARS_ENABLED = ');
    expect(SRC.slice(0, idx).split('\n').slice(-2).join('\n')).toMatch(/Pinned by: dailyBarsFlags\.test\.js/);
  });
  it('its module is registered with the guard, and the flag is no longer registered as dark by design', () => {
    expect(GUARD).toMatch(/'src\/config\/dailyBarsFlags\.js'/);
    expect(GUARD).not.toMatch(/^ {2}DAILY_BARS_ENABLED:$/m);
  });
  it('the module has no imports (nothing on the client reads it), and the flag is not a line in featureFlags.js', () => {
    expect(SRC).not.toMatch(/^import /m);
    expect(FEATURE_FLAGS).not.toMatch(/DAILY_BARS/);
  });
});
