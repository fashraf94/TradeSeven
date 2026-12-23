// api/_utils/archetypeRead/families.test.js
//
// Beta task 6.5 — THE REGISTER AGAINST WHAT IT RESTS ON (rules 7, 8 and 12): each family is a family of the scan, its lines
// were written for the rule set the scan's rows are made by, the patterns and checks are the scan's own names, the steps a
// read plays to are the lines file's steps, and the archetype ids are the game's.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DV1_PATTERN, PATTERN_CHECKS, PATTERN_ORDER, ROWS, SCAN_FAMILIES, dv1RuleSet, scanVersions, sectorFundOf } from './__fixtures__/rows.js';
import { DV1_WRITTEN_FOR, DV_CHECKS, FAMILIES, PATTERNS, familyOfArchetype } from './families.js';
import { LABELS, PLAY_THE_PATTERN, READ_LINES } from './lines.js';
import { DV1_FAMILY, STOCK_UNIVERSE, TF1_FAMILY, TF_SETUP_V1_THRESHOLDS as T, describeRuleSet } from './source.js';

const HERE = dirname(fileURLToPath(import.meta.url));

describe('the register of families (rule 8)', () => {
  it('holds the Trend Follower\'s and the Diversifier\'s, each under the scan\'s own name for it', () => {
    expect(Object.keys(FAMILIES)).toEqual(['tf1', 'dv1']);
    expect([TF1_FAMILY, DV1_FAMILY]).toEqual(['tf1', 'dv1']);
    for (const [name, family] of Object.entries(FAMILIES)) expect(family.family).toBe(name);
    expect(Object.fromEntries(Object.values(FAMILIES).map((f) => [f.family, [f.archetype, f.needsCover, f.labels]]))).toEqual({
      tf1: ['momentum_chaser', false, [LABELS.lookOnly]],
      dv1: ['diversifier', true, [LABELS.lookOnly, LABELS.noFinishedCases]],
    });
  });
  // one way only: a family the scan adds later (the Contrarian's) has no mapping here until its lines are built, and its
  // player gets `no_family`. So the scan may grow without this folder going red.
  it('every family here is a family the nightly job runs', () => {
    const scans = SCAN_FAMILIES.map((f) => f.family);
    expect(Object.keys(FAMILIES).filter((f) => !scans.includes(f))).toEqual([]);
  });
  it('every line belongs to one family or to "not judged", and every family\'s codes are lines', () => {
    const codes = Object.values(FAMILIES).flatMap((f) => f.codes);
    expect(new Set(codes).size).toBe(codes.length);
    expect([...codes, 'N1', 'N2', 'N3'].sort()).toEqual(Object.keys(READ_LINES).sort());
    expect(FAMILIES.tf1.codes.every((c) => c.startsWith('T'))).toBe(true);
    expect(FAMILIES.dv1.codes.every((c) => c.startsWith('D'))).toBe(true);
  });
  it('is frozen', () => {
    expect([Object.isFrozen(FAMILIES), Object.isFrozen(FAMILIES.tf1), Object.isFrozen(FAMILIES.dv1.codes), Object.isFrozen(DV1_WRITTEN_FOR.windows), Object.isFrozen(PATTERNS)]).toEqual([true, true, true, true, true]);
  });
});

describe('one player, one archetype, one family (rule 7)', () => {
  // The archetype's game configuration is fenced (docs/BUILD_RULES.md §1) and its importers are counted: its ids are read
  // from its text here, and the file is not imported.
  const text = readFileSync(join(HERE, '..', 'agentArchetypeConfig.js'), 'utf8').replace(/\r\n/g, '\n');
  const block = text.slice(text.indexOf('export const ARCHETYPE_CONFIGS = {'), text.indexOf('\n};', text.indexOf('export const ARCHETYPE_CONFIGS = {')));
  const ids = [...block.matchAll(/^ {2}([a-z_]+): \{\n {4}label: '([^']+)'/gm)].map((m) => [m[1], m[2]]);

  it('the game\'s six archetypes, read from the configuration', () => {
    expect(ids).toEqual([['momentum_chaser', 'Trend Follower'], ['analyst', 'Fundamental Investor'], ['diversifier', 'Diversifier'], ['contrarian', 'Contrarian'], ['degen', 'Speculator'], ['guardian', 'Capital Preserver']]);
  });
  it('the Trend Follower and the Diversifier have a family; the other four have none on main', () => {
    expect(Object.fromEntries(ids.map(([id]) => [id, familyOfArchetype(id)]))).toEqual({ momentum_chaser: 'tf1', analyst: null, diversifier: 'dv1', contrarian: null, degen: null, guardian: null });
    for (const family of Object.values(FAMILIES)) expect(ids.map(([id]) => id)).toContain(family.archetype);
    expect(new Set(Object.values(FAMILIES).map((f) => f.archetype)).size).toBe(Object.keys(FAMILIES).length);
  });
  it('what is no archetype id has no family: a label, a family\'s name, a name every object has', () => {
    for (const not of ['Trend Follower', 'Diversifier', 'tf1', 'dv1', 'MOMENTUM_CHASER', ' momentum_chaser', 'toString', 'constructor', '__proto__', '', null, undefined, 0, {}, ['diversifier']]) expect(familyOfArchetype(not)).toBe(null);
  });
});

describe('the lines were written for the rule sets the scan\'s rows are made by', () => {
  it('the Trend Follower\'s: the evaluator\'s own rule set, as every tf1 row carries it', () => {
    expect(FAMILIES.tf1.ruleSet()).toEqual(describeRuleSet());
    expect(FAMILIES.tf1.ruleSet()).toEqual(scanVersions().ruleSet);
    expect(ROWS.T1.scan.ruleSet).toEqual(FAMILIES.tf1.ruleSet());
    expect(SCAN_FAMILIES.find((f) => f.family === 'tf1').versions().ruleSet).toEqual(FAMILIES.tf1.ruleSet());
  });
  it('the Diversifier\'s: the windows its lines name, which are the scan\'s today', () => {
    expect(FAMILIES.dv1.ruleSet()).toEqual({ setupVersion: 'dv-setup-v1', windows: { average: 50, high: 20, range: 14, strength: 20 } });
    expect(dv1RuleSet()).toEqual(FAMILIES.dv1.ruleSet());
    expect(ROWS.D1.scan.ruleSet).toEqual(FAMILIES.dv1.ruleSet());
    expect(SCAN_FAMILIES.find((f) => f.family === 'dv1').versions().ruleSet).toEqual(FAMILIES.dv1.ruleSet());
  });
  it('the numbers the lines say in words are the rule set\'s numbers', () => {
    const word = { 3: 'three', 5: 'five' };
    expect([T.smaFastLength, T.smaSlowLength, T.swingLookbackBars, T.pullbackTouchWindowBars, T.slowSmaRisingWindowBars, T.breakoutVolumeMultiple]).toEqual([20, 50, 20, 3, 5, 1.5]);
    expect(READ_LINES.T1).toContain(`its ${T.smaFastLength}-day average`);
    expect(READ_LINES.T1).toContain(`in the last ${word[T.pullbackTouchWindowBars]} sessions`);
    expect(READ_LINES.T2).toContain(`its ${T.swingLookbackBars}-session high`);
    expect(READ_LINES.T7).toContain(`its ${T.smaSlowLength}-day`);
    expect(PLAY_THE_PATTERN.patterns.pullback_resume.steps[1].holds).toContain(`${word[T.slowSmaRisingWindowBars]} sessions ago`);
    const { windows } = DV1_WRITTEN_FOR;
    expect(READ_LINES.D1).toContain(`its ${windows.average}-day average`);
    expect(READ_LINES.D1).toContain(`over the last ${windows.strength} sessions`);
    expect(READ_LINES.D2).toContain(`its ${windows.high}-session high`);
  });
});

describe('the patterns, the checks and the steps are the scan\'s and the lines file\'s own (rule 12)', () => {
  it('the three patterns by the names the rows carry', () => {
    expect([PATTERNS.breakout, PATTERNS.pullback].sort()).toEqual([...PATTERN_ORDER].sort());
    expect(PATTERNS.firstCloseAbove).toBe(DV1_PATTERN);
    expect([ROWS.T1.pattern, ROWS.T3.pattern, ROWS.D1.pattern]).toEqual([PATTERNS.pullback, PATTERNS.breakout, PATTERNS.firstCloseAbove]);
    for (const pattern of Object.values(PATTERNS)) expect(Object.keys(PLAY_THE_PATTERN.patterns)).toContain(pattern);
  });
  it('the checks T4 and T5 are told apart by are the evaluator\'s; the Diversifier\'s three are its rows\'', () => {
    expect(PATTERN_CHECKS.breakout).toEqual(expect.arrayContaining(['breakout_close', 'breakout_volume']));
    expect(PATTERN_CHECKS.pullback_resume).toEqual(expect.arrayContaining(['pullback_touch']));
    expect(ROWS.T4.failedChecks.map((c) => c.id)).toEqual(['breakout_close', 'breakout_volume', 'pullback_touch']);
    expect(ROWS.T5.failedChecks.map((c) => c.id)).toEqual(['breakout_volume', 'pullback_touch']);
    expect(ROWS.D1.entry.checks.map((c) => c.id)).toEqual([DV_CHECKS.above, DV_CHECKS.first, DV_CHECKS.ahead]);
    // the lines file's section 13, row by row: which of the three failed
    expect(Object.fromEntries(['D4', 'D5', 'D6', 'D6l', 'D7'].map((name) => [name, [ROWS[name].failed, ROWS[name].failedChecks.map((c) => c.id)]]))).toEqual({
      D4: ['below_average', ['close_above_average']],
      D5: ['below_average_lagging', ['close_above_average', 'ahead_of_sector_fund']],
      D6: ['already_above', ['prior_close_at_or_under_average']],
      // above for weeks and behind its fund: two checks fail, and the scan's word is still "already above"
      D6l: ['already_above', ['prior_close_at_or_under_average', 'ahead_of_sector_fund']],
      D7: ['lagging_sector', ['ahead_of_sector_fund']],
    });
  });
  it('the step each waiting line plays to is that step of the lines file', () => {
    const heading = (pattern, step) => PLAY_THE_PATTERN.patterns[pattern].steps[step - 1].heading;
    const lengths = Object.fromEntries(Object.entries(PLAY_THE_PATTERN.patterns).map(([name, p]) => [name, p.steps.length]));
    // found plays every step: 6, 6 and 5
    expect([lengths.pullback_resume, lengths.breakout, lengths.first_close_above_average]).toEqual([6, 6, 5]);
    // T4 as far as step 3 of Pullback and Resume; T5 step 4 of Breakout; T6 step 5 of either; D4 step 3; D3 step 4
    expect([heading('pullback_resume', 3), heading('breakout', 4), heading('pullback_resume', 5), heading('breakout', 5), heading('first_close_above_average', 3), heading('first_close_above_average', 4)]).toEqual([
      'It dipped to its 20-day average', 'On active volume', 'It is not stretched', 'It is not stretched', 'Today it closed back above', 'It adds a sector you do not cover',
    ]);
  });
});

describe('the sector of the join and of the line', () => {
  it('one sector, one fund: joining on the scan\'s sector fund is joining on the sector', () => {
    const sectors = Object.entries(STOCK_UNIVERSE).filter(([, s]) => s && typeof s === 'object' && typeof s.etf === 'string');
    expect(sectors.length).toBeGreaterThanOrEqual(11);
    expect(new Set(sectors.map(([, s]) => s.etf)).size).toBe(sectors.length);
    for (const [, s] of sectors) expect(typeof s.name === 'string' && s.name.trim().length > 0).toBe(true);
  });
  it('a row\'s sector id names its sector, and its fund is the scan\'s fund of the stock', () => {
    for (const name of ['D1', 'D5', 'D6', 'D7']) {
      const row = ROWS[name];
      expect(STOCK_UNIVERSE[row.sectorId].etf).toBe(row.sectorFund);
      expect(sectorFundOf(row.symbol)).toBe(row.sectorFund);
    }
    expect([STOCK_UNIVERSE[ROWS.D1.sectorId].name, STOCK_UNIVERSE[ROWS.D5.sectorId].name]).toEqual(['Technology', 'Financials']);
  });
});
