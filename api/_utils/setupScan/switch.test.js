// api/_utils/setupScan/switch.test.js
//
// Beta task 5.2, session 3 — THE SWITCH'S READER: only a literal true is on, read at each call; a flag that cannot be read
// is off. The flag's own value is pinned in src/config/setupScanFlags.test.js.

import { describe, it, expect, vi } from 'vitest';
import { setupScanOn } from './switch.js';

const flag = vi.hoisted(() => ({ value: false }));
vi.mock('../../../src/config/setupScanFlags.js', () => ({
  get SETUP_SCAN_ENABLED() { if (flag.value instanceof Error) throw flag.value; return flag.value; },
}));

describe('the setup scan\'s switch', () => {
  it('is on for true alone, whenever it is asked', () => {
    const answers = [true, false, 'true', 1, null, undefined, new Error('no flag'), true].map((value) => { flag.value = value; return setupScanOn(); });
    expect(answers).toEqual([true, false, false, false, false, false, false, true]);
  });
});
