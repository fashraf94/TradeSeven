// api/_utils/setupScan/levelsImported.test.js
//
// Beta task 5.2, session 1 — the levels are the Chart view's own, passed on and never worked out again (rule 5: "the levels
// restated instead of imported" is a planted bug the build must catch). setupLevelsOf is replaced by one that returns
// numbers no rule would give, and that do not agree with each other; the scan must hand on exactly those. In a file of its own: the replacement is for the file.

import { describe, it, expect, vi } from 'vitest';

const MARKED = { rule: 'marked', close: 11, low: 7, atr: 3, high: 19, stop: 5, risk: 4, target: 19, reward: 3, ratio: 9 };
vi.mock('../../../src/components/Research/ChartRead/setupLevels.js', async (importOriginal) => ({ ...(await importOriginal()), setupLevelsOf: () => ({ ...MARKED }) }));

const { rowOf } = await import('./row.js');
const { caseOf } = await import('./case.js');
const { COMPUTED_AT, historyFrom, nightsTo, pullbackBars } = await import('./__fixtures__/scanBars.js');

const S = '2026-06-24';

describe('the levels come from setupLevels.js and nowhere else', () => {
  it('whatever it returns is the row\'s and the case\'s, field for field', () => {
    const row = rowOf({ session: S, symbol: 'AAPL', history: historyFrom('AAPL', pullbackBars(S)), nights: nightsTo(S), computedAt: COMPUTED_AT, reconstruction: true });
    expect([row.answer, row.levels, row.levelsWhy]).toEqual(['setup', MARKED, null]);
    expect(caseOf({ row, prior: null }).levels).toEqual(MARKED);
  });
});
