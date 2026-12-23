// src/config/setupScanFlags.test.js
//
// Beta task 5.2, session 3 — THE SWITCH'S PIN (BUILD_RULES §2; the planWakeFlags.test.js precedent): one pin, a Pinned-by
// pointer the flag-pin guard keeps honest, and a DARK_BY_DESIGN registration a deliberate flip drops in the same commit.
//
// SETUP_SCAN_ENABLED is TRUE (its own pull request, on the plan thread's prompt of 22 Dec 2026; built dark in session 3): the
// pin row says true, the registration row says the flag is no longer dark by design, and the DARK_BY_DESIGN entry is dropped,
// in one commit. Turning it off moves all three back in one commit.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { SETUP_SCAN_ENABLED } from './setupScanFlags.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(path.join(HERE, f), 'utf8').replace(/\r\n/g, '\n');

describe('SETUP_SCAN_ENABLED — the pin (BUILD_RULES §2)', () => {
  it('is LIVE: SETUP_SCAN_ENABLED is true', () => {
    // THE ROW THAT MOVED WITH THE FLIP, in the flip commit itself.
    expect(SETUP_SCAN_ENABLED).toBe(true);
  });
  it('is a plain boolean export the flag-pin guard can scan, with a Pinned-by pointer naming this file', () => {
    const src = read('setupScanFlags.js');
    expect(src).toMatch(/^export const SETUP_SCAN_ENABLED = (true|false);$/m);
    const idx = src.indexOf('export const SETUP_SCAN_ENABLED = ');
    expect(src.slice(0, idx).split('\n').slice(-2).join('\n')).toMatch(/Pinned by: setupScanFlags\.test\.js/);
  });
  it('its module is registered with the guard, and the flag is no longer registered as dark by design', () => {
    const guard = read('flagPinGuard.test.js');
    expect(guard).toMatch(/'src\/config\/setupScanFlags\.js'/);
    expect(guard).not.toMatch(/^ {2}SETUP_SCAN_ENABLED:$/m);
  });
  it('the module has no imports (nothing on the client reads it), and the flag is not a line in featureFlags.js', () => {
    expect(read('setupScanFlags.js')).not.toMatch(/^import /m);
    expect(read('featureFlags.js')).not.toMatch(/SETUP_SCAN_ENABLED/);
  });
});
