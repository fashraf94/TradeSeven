// src/config/connectionsFlags.test.js
//
// The Connections tab: THE SWITCH'S PIN (BUILD_RULES section 2). CONNECTIONS_MODE is a WORD OF THREE ('off', 'listed', 'everyone'), so the flag-pin
// guard, which reads true/false constants named *_ENABLED, cannot see it, and its DARK_BY_DESIGN list cannot hold it (that list refuses any key it
// cannot see). It is pinned here and noted in the guard's list. Who has the tab at each word is hub/plansTabs.test.js's to hold.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { CONNECTIONS_MODE } from './connectionsFlags.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(path.join(HERE, f), 'utf8').replace(/\r\n/g, '\n');

describe('CONNECTIONS_MODE: the pin (BUILD_RULES section 2)', () => {
  it("merges at 'listed': the founder's own two accounts; 'everyone' waits for the founder's yes to the sentences and the 14 texts tried with the model", () => {
    // THE ROW A FLIP MOVES, in the flip commit itself.
    expect(CONNECTIONS_MODE).toBe('listed');
  });
  it('is written as one of its three words on one line, with a Pinned-by pointer naming this file', () => {
    const src = read('connectionsFlags.js');
    expect(src).toMatch(/^export const CONNECTIONS_MODE = '(off|listed|everyone)';$/m);
    const idx = src.indexOf('export const CONNECTIONS_MODE = ');
    expect(src.slice(0, idx).split('\n').slice(-2).join('\n')).toMatch(/Pinned by: connectionsFlags\.test\.js/);
  });
  it('the flag-pin guard cannot hold it, and carries a note of it instead: no key, no registered module, the note with where its pin is', () => {
    const guard = read('flagPinGuard.test.js');
    expect(guard).not.toMatch(/^ {2}CONNECTIONS_\w+:/m);
    expect(guard).not.toMatch(/'src\/config\/connectionsFlags\.js',/);
    expect(guard).toMatch(/^ {2}\/\/ CONNECTIONS_MODE intentionally ABSENT[\s\S]{0,900}connectionsFlags\.test\.js/m);
  });
  it('the module has no imports and this one export, and the switch is not a line in featureFlags.js', async () => {
    expect(read('connectionsFlags.js')).not.toMatch(/^import /m);
    expect(read('featureFlags.js')).not.toMatch(/CONNECTIONS_/);
    expect(Object.keys(await import('./connectionsFlags.js'))).toEqual(['CONNECTIONS_MODE']);
  });
});
