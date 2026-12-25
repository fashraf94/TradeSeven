// api/_utils/practiceField/tradeSizing.reviewed.test.js
//
// Beta task 6.2: THE THREE REVIEWED PAIRS ARE THE RULE'S OWN (Astra's review of session 2, question 22: "Pin the three
// reviewed families, setup versions and levels rules in sizing itself ... Explicit support must be enforced by the
// rule."). Until v0.5 the rule read each family's setup version and levels rule from the scan's own list as it stood,
// so a family the scan had moved on was sized at once, on a version nobody had reviewed: Astra moved the Contrarian to
// a version of her own and it "immediately received 74.726616 shares".
//
// THIS FILE IS THAT CASE. The scan's list of families is doubled here: each family's `versions()` gives its real
// answer, but for one family (the one a row names) the setup version is another. Everything else is the scan's own and
// the rule's own, whole: the fixtures make their setups with the scan's functions, so a setup of the moved family
// carries the moved version in its `scan` record, as a night's setup would the day the scan moved. Each row loads the
// rule afresh, so a rule that read the list when it was loaded would read the moved one.
//
// (The comparison of the three pairs with the scan's own of today is in tradeSizing.test.js. NO PRICE HERE IS REAL.)

import { describe, it, expect, vi } from 'vitest';

// A row loads the rule and its fixtures afresh: seconds of work on a busy machine, over the default 5.
vi.setConfig({ testTimeout: 30_000 });

/** The family the scan has moved on, and the setup version it moved to; none while `family` is null. Read by the double at each call. */
const moved = vi.hoisted(() => ({ family: null, setupVersion: null }));

vi.mock('../setupScan/families.js', async (importOriginal) => {
  const real = await importOriginal();
  const versionsOf = (f) => () => {
    const versions = f.versions();
    return f.family === moved.family ? { ...versions, ruleSet: { ...versions.ruleSet, setupVersion: moved.setupVersion } } : versions;
  };
  return { ...real, FAMILIES: real.FAMILIES.map((f) => ({ ...f, versions: versionsOf(f) })) };
});

/** The three pairs Astra reviewed, letter for letter. */
const REVIEWED = [
  { family: 'tf1', setupVersion: 'tf-setup-v1', levelsRule: 'pullback-resume-levels/v0.1' },
  { family: 'dv1', setupVersion: 'dv-setup-v1', levelsRule: 'first-close-above-levels/v0.1' },
  { family: 'ct1', setupVersion: 'ct-setup-v1', levelsRule: 'failed-breakdown-levels/v0.1' },
];
/** What each family's worked setup is sized at on an empty book of $100,000 (tradeSizing.test.js works each by hand). */
const SHARES = { tf1: 74.726616, dv1: 74.707356, ct1: 74.726616 };

/** The rule and its fixtures, loaded afresh on a scan that has moved `family` to `setupVersion` (or moved nothing). */
async function onAScanThatMoved(family = null, setupVersion = null) {
  Object.assign(moved, { family, setupVersion });
  vi.resetModules();
  const rule = await import('./tradeSizing.js');
  const cases = await import('./__fixtures__/tradeSizingCases.js');
  // each family's worked setup, made by the scan's own rule for it; its `scan` record is what the scan's list says today
  const worked = {
    tf1: () => cases.sizingInput(),
    dv1: () => { const x = cases.sizingInput(); x.setup = cases.setupOf(cases.averageLevels({ close: 100.4, average: 99.8, atr: 3.0564, high: 108.4 }), { family: 'dv1' }); return x; },
    ct1: () => { const x = cases.sizingInput(); x.setup = cases.setupOf(cases.breakdownLevels({ close: 100.4, low: 97.51, atr: 3.0564, average: 108.4 }), { family: 'ct1', pattern: 'failed_breakdown_reclaim' }); return x; },
  };
  return { rule, cases, worked };
}

describe('the three reviewed pairs are written in the rule: a family the scan has moved on takes no money until it is reviewed again', () => {
  it('on the scan as it stands, each family\'s worked setup is sized: the refusals below are the moved version\'s doing', async () => {
    const { rule, cases, worked } = await onAScanThatMoved();
    expect(rule.SIZED_FAMILIES).toEqual(REVIEWED);
    for (const { family, setupVersion, levelsRule } of REVIEWED) {
      const input = worked[family]();
      expect([cases.scanOf(family).ruleSet.setupVersion, cases.scanOf(family).levelsRule], family).toEqual([setupVersion, levelsRule]);
      expect(input.setup.scan.ruleSet.setupVersion, family).toBe(setupVersion);
      const a = rule.sizeTradeOf(input);
      expect([a.setup.family, a.money.answer, a.size.shares], family).toEqual([family, 'sized', SHARES[family]]);
    }
  });

  it.each([
    // HER CASE: the Contrarian on a version of the scan's that nobody reviewed (she used v0.2)
    ['ct1', 'ct-setup-v0.2'],
    ['ct1', 'ct-setup-v2'],
    // and the same for the other two families
    ['tf1', 'tf-setup-v2'],
    ['dv1', 'dv-setup-v2'],
  ])('the scan moves %s to %s: that family\'s setup is Follow it only, by the rule\'s own list (v0.4 sized it at once, at its full size)', async (family, setupVersion) => {
    const { rule, cases, worked } = await onAScanThatMoved(family, setupVersion);
    // the double is in place: the scan's own list names the new version, and a setup of the family carries it
    expect(cases.scanOf(family).ruleSet.setupVersion).toBe(setupVersion);
    const input = worked[family]();
    expect(input.setup.scan.ruleSet.setupVersion).toBe(setupVersion);
    const a = rule.sizeTradeOf(input);
    // NO MONEY. (v0.4: `['sized', 74.726616]` for the Contrarian, as Astra found.)
    expect([a.money.answer, a.size?.shares ?? null]).toEqual(['follow_only', null]);
    const reviewed = REVIEWED.find((r) => r.family === family);
    expect(a.money.reasons).toEqual([{
      code: 'family_not_supported', input: 'setup', family, because: 'not_as_reviewed', fields: ['scan.ruleSet.setupVersion'],
      setupVersion: reviewed.setupVersion, levelsRule: reviewed.levelsRule,
    }]);
    expect([a.setup.family, a.limits]).toEqual([family, null]);
    // THE RULE'S LIST DID NOT MOVE WITH THE SCAN: it is the three pairs as reviewed
    expect(rule.SIZED_FAMILIES).toEqual(REVIEWED);
    // the other two families are sized as ever
    for (const other of REVIEWED.filter((r) => r.family !== family)) {
      const b = rule.sizeTradeOf(worked[other.family]());
      expect([other.family, b.money.answer, b.size.shares]).toEqual([other.family, 'sized', SHARES[other.family]]);
    }
    // and a setup of the moved family that still carries the reviewed version (one made before the scan moved) is sized
    const earlier = worked[family]();
    earlier.setup.scan = { ...earlier.setup.scan, ruleSet: { ...earlier.setup.scan.ruleSet, setupVersion: reviewed.setupVersion } };
    expect([rule.sizeTradeOf(earlier).money.answer, rule.sizeTradeOf(earlier).size.shares]).toEqual(['sized', SHARES[family]]);
  });
});
