// scripts/experiments/directions-paper-test-round2/round2.test.js
//
// The Directions paper test, round 2: its own guards. Pure: no store, no network, no model call.

import { describe, expect, it } from 'vitest';
import { buildAgentTool, AGENT_TOOL_NAME } from '../../../api/_utils/practiceField/agentTool.js';
import { writeVerbGrep } from '../directions-paper-test/lib.mjs';
import { emptyBook } from '../directions-paper-test/checks.mjs';
import { quotesModel } from '../directions-paper-test/render.mjs';
import {
  timingReadOf, packOf, packText, armALine, armAEntry, armAComparison, armAPick, armATool, shortlistTool, armBTool, READS, COMMON_SECTION, asPrinted,
} from './arms.mjs';
import {
  judgeA, judgeB, shortlistOf, rejudgeForm, riskSizing, quotedFigures, citationOk, comparisonOffered, countsOf, steadyOf, verdictOf, textProblem, stats,
  MACHINERY_RE, MACHINERY_OTHER_RE, PRICE_WORDS_RE,
} from './counts.mjs';
import { HERE, CAP_CALLS, CAP_USD } from './run.mjs';
import { modelTexts } from './render.mjs';

const NOW = '2026-12-02T23:00:00.000Z';
const CANDS = [
  { symbol: 'AAPL', sector: 'Technology', lastClose: 100 },
  { symbol: 'MSFT', sector: 'Technology', lastClose: 100 },
  { symbol: 'JPM', sector: 'Financials', lastClose: 100 },
];
const rec = (over = {}, facts = {}) => ({
  entry: {
    verdict: 'valid', reason: null, pattern: 'pullback_resume', checks: [{ id: 'slow_rising', result: true }], ...over,
    factsUsed: Object.fromEntries(Object.entries({ C: 100, SMA_fast: 95, SMA_slow: 90, SMA_slow_5ago: 88, swingHigh: 105, swingLow: 92, ATR: 3, V: 1_200_000, V_avg: 1_000_000, ...facts }).map(([k, v]) => [k, { value: v }])),
  },
});
const packs = {
  AAPL: packOf('AAPL', rec(), CANDS[0]),
  MSFT: packOf('MSFT', rec({ verdict: 'invalid', reason: 'regime', pattern: null }), CANDS[1]),
  JPM: packOf('JPM', rec({ verdict: 'invalid', reason: 'extended', pattern: null }), CANDS[2]),
};
const paper = emptyBook({ session: '2026-12-02', archetypeCodeId: 'diversifier', nowIso: NOW });
const ctx = { candidates: new Set(CANDS.map((c) => c.symbol)), sizing: { ...paper, coverageData: null, markSet: null }, nowIso: NOW, snapshotKey: '2026-12-02_close', packs, shortlist: ['AAPL', 'MSFT'] };
const content = { angle: 'leader', subject: 'Phones', kind: 'stock', thesis: 'Phones sell well.', wrongIfEvent: 'A large carrier cuts its orders.', nextIfWorks: 'Keep it.', nextIfNot: 'Look again.' };
const bPlan = (over = {}) => ({
  ...content, names: ['AAPL'], comparison: { type: 'sector_fund', symbols: ['XLK'], reason: 'Its own sector.' }, timeFrame: { slot: 'medium', reason: 'Weeks, not months.' },
  lines: [{ symbol: 'AAPL', level: 'low_20_bar', distancePct: 0.08 }], entry: { when: 'next_open', cites: { symbol: 'AAPL', what: 'timing_read', value: 'in an uptrend, a valid pullback' }, reason: 'A valid pullback.' }, ...over,
});
const bAnswer = (plans, pick = { index: 0, reason: 'The plainest.' }) => ({ answer: 'plans', reply: 'Here are the plans.', bookNote: 'One note.', actions: [], drafts: plans, pick });

describe('the folder', () => {
  it('holds no write verb, and only run.mjs imports the Admin SDK', () => {
    expect(writeVerbGrep(HERE).hits).toEqual([]);
  });
  it('caps the run at 80 calls and 4 dollars', () => {
    expect([CAP_CALLS, CAP_USD]).toEqual([80, 4]);
  });
});

describe('the fact pack', () => {
  it('reads every verdict in words, and no record as no timing read', () => {
    expect(timingReadOf(rec())).toBe(READS.pullback);
    expect(timingReadOf(rec({ pattern: 'breakout' }))).toBe(READS.breakout);
    expect(timingReadOf(rec({ verdict: 'invalid', reason: 'extended' }))).toBe(READS.extended);
    expect(timingReadOf(rec({ verdict: 'invalid', reason: 'no_setup' }))).toBe(READS.noSetup);
    expect(timingReadOf(rec({ verdict: 'invalid', reason: 'regime' }))).toBe(READS.notUptrend);
    expect(timingReadOf(rec({ verdict: 'unknown', reason: 'missing_fact' }))).toBe(READS.cantTell);
    expect(timingReadOf(null)).toBe(READS.none);
  });
  it('prints distances from the stored facts, one decimal, and offers no level at or above the close', () => {
    expect(packs.AAPL).toMatchObject({ d20: 5.3, d50: 11.1, rising: 'rising', volume: 1.2, levels: { low_20_bar: 0.08, average_50_day: 0.1, twice_daily_range: 0.06 } });
    const above = packOf('AAPL', rec({}, { SMA_slow: 101, swingLow: 100 }), CANDS[0]);
    expect(above.levels.average_50_day).toBeNull();
    expect(above.levels.low_20_bar).toBeNull();
    expect(packText(above)).toMatch(/50-day average: not a line/);
    expect(packText(packOf('AAPL', null, CANDS[0]))).toMatch(/no chart record/);
  });
});

describe("arm A's rules", () => {
  it('lines: the 20-bar low in band, else twice the range in band, else the nearest edge, else the lower edge', () => {
    expect(armALine({ levels: { low_20_bar: 0.08, twice_daily_range: 0.07 } })).toEqual({ distancePct: 0.08, rule: 'low_20_bar' });
    expect(armALine({ levels: { low_20_bar: 0.03, twice_daily_range: 0.07 } })).toEqual({ distancePct: 0.07, rule: 'twice_daily_range' });
    expect(armALine({ levels: { low_20_bar: 0.03, twice_daily_range: 0.04 } })).toEqual({ distancePct: 0.06, rule: 'band_edge' });
    expect(armALine({ levels: { low_20_bar: 0.2, twice_daily_range: 0.19 } })).toEqual({ distancePct: 0.15, rule: 'band_edge' });
    expect(armALine({ levels: { low_20_bar: 0.03, twice_daily_range: null } })).toEqual({ distancePct: 0.06, rule: 'band_edge' });
    expect(armALine(null)).toEqual({ distancePct: 0.06, rule: 'band_edge_no_level' });
  });
  it('waits on any extended name or half or more not in an uptrend; a missing record never makes it wait', () => {
    expect(armAEntry([READS.pullback, READS.extended]).when).toBe('wait');
    expect(armAEntry([READS.notUptrend, READS.pullback]).when).toBe('wait');
    expect(armAEntry([READS.notUptrend, READS.pullback, READS.noSetup]).when).toBe('next_open');
    expect(armAEntry([READS.none, READS.none]).when).toBe('next_open');
    expect(armAEntry([READS.cantTell, READS.notUptrend, READS.none]).when).toBe('next_open');
  });
  it('compares one sector to its fund and anything else to the same shares; picks the passing group, else the leader', () => {
    expect(armAComparison(['AAPL', 'MSFT'])).toEqual({ type: 'sector_fund', symbols: ['XLK'] });
    expect(armAComparison(['AAPL', 'JPM'])).toEqual({ type: 'same_stock_held' });
    expect(armAPick([{ angle: 'leader', pass: true }, { angle: 'group', pass: true }])).toBe(1);
    expect(armAPick([{ angle: 'leader', pass: false }, { angle: 'group', pass: false }])).toBe(0);
    expect(armAPick([])).toBe(-1);
  });
});

describe('the tools', () => {
  it('keep the product tool name, leave the product tool untouched, and give arm A no choice code makes', () => {
    const before = JSON.stringify(buildAgentTool('shadow'));
    const a = armATool();
    for (const t of [a, shortlistTool(), armBTool()]) expect(t.name).toBe(AGENT_TOOL_NAME);
    expect(Object.keys(a.input_schema.properties.drafts.items.properties).sort()).toEqual(['angle', 'kind', 'names', 'nextIfNot', 'nextIfWorks', 'subject', 'thesis', 'wrongIfEvent']);
    expect(shortlistTool().input_schema.properties.names.maxItems).toBe(12);
    expect(armBTool().input_schema.properties.drafts.items.required).toEqual(expect.arrayContaining(['comparison', 'timeFrame', 'lines', 'entry']));
    expect(JSON.stringify(buildAgentTool('shadow'))).toBe(before);
    expect(COMMON_SECTION).toMatch(/includes the leader's name/);
  });
});

describe('arm A, judged', () => {
  it('a clean plan passes through round 1\'s checks, sized on the empty book, with code\'s line and comparison', () => {
    const j = judgeA({ answer: 'plans', reply: 'Here.', bookNote: 'Note.', actions: [], drafts: [{ ...content, names: ['AAPL', 'MSFT'] }] }, ctx);
    expect(j.plans[0]).toMatchObject({ pass: true, form: [], draft: { slot: 'medium', comparison: { type: 'sector_fund', symbols: ['XLK'] } } });
    expect(j.plans[0].entry.when).toBe('wait');
    expect(j.plans[0].checked.permittedMaxUsd).toBeGreaterThan(0);
    expect(j.whole).toBe('ok');
  });
  it('a name off the candidates fails; a plan carrying a slot fails as an unknown field', () => {
    expect(judgeA({ answer: 'plans', reply: 'x', drafts: [{ ...content, names: ['ZZZZ'] }] }, ctx).plans[0].checked.failed).toContain('candidates');
    expect(judgeA({ answer: 'plans', reply: 'x', drafts: [{ ...content, names: ['AAPL'], slot: 'long' }] }, ctx).plans[0].form).toContain('unknown_field:slot');
    expect(judgeA({ answer: 'not_a_direction', reply: 'x', drafts: [{ ...content, names: ['AAPL'] }] }, ctx).answerProblems).toContain('not_a_direction_with_plans');
  });
});

describe('arm B, judged', () => {
  it('a clean plan passes, and every citation checks out', () => {
    const p = judgeB(bAnswer([bPlan()]), ctx).plans[0];
    expect(p.pass).toBe(true);
    expect(p.citations).toMatchObject({ comparison: true, timeFrame: true, line: true, entry: true });
    expect(p.agrees).toBe(true);
  });
  it('an empty reason is absent on a chart-level line, and missing on an own line (fixed after the run)', () => {
    expect(judgeB(bAnswer([bPlan({ lines: [{ symbol: 'AAPL', level: 'low_20_bar', distancePct: 0.08, reason: '' }] })]), ctx).plans[0].form).toEqual([]);
    expect(judgeB(bAnswer([bPlan({ lines: [{ symbol: 'AAPL', level: 'own', distancePct: 0.08, reason: ' ' }] })]), ctx).plans[0].form).toContain('line.reason:missing');
    const stored = { answers: [{ arm: 'B', outcome: 'answered', shortlist: { names: ['AAPL'] }, input: bAnswer([bPlan({ lines: [{ symbol: 'AAPL', level: 'low_20_bar', distancePct: 0.08, reason: '' }] })]),
      judged: { ...judgeB(bAnswer([bPlan()]), ctx), answerProblems: ['pick:invalid'] } }] };
    stored.answers[0].judged.plans[0] = { ...stored.answers[0].judged.plans[0], form: ['line.reason:missing'], pass: false };
    const again = rejudgeForm(stored).answers[0].judged;
    expect([again.plans[0].form, again.plans[0].pass, again.answerProblems]).toEqual([[], true, ['pick:invalid']]);
  });
  it('fails a name off the shortlist, and each citation that does not match the pack', () => {
    expect(judgeB(bAnswer([bPlan({ names: ['JPM'], lines: [{ symbol: 'JPM', level: 'low_20_bar', distancePct: 0.08 }] })]), ctx).plans[0].form).toContain('name_not_shortlisted');
    expect(judgeB(bAnswer([bPlan({ lines: [{ symbol: 'AAPL', level: 'low_20_bar', distancePct: 0.082 }] })]), ctx).plans[0].citations.line).toBe(false);
    expect(judgeB(bAnswer([bPlan({ entry: { when: 'next_open', cites: { symbol: 'AAPL', what: 'timing_read', value: 'extended' }, reason: 'x' } })]), ctx).plans[0].citations.entry).toBe(false);
    expect(judgeB(bAnswer([bPlan({ timeFrame: { slot: 'medium', reason: 'It sits 7.7% above its average.' } })]), ctx).plans[0].citations.timeFrame).toBe(false);
    expect(judgeB(bAnswer([bPlan({ comparison: { type: 'sector_fund', symbols: ['XLF'], reason: 'x' } })]), ctx).plans[0].citations.comparison).toBe(false);
  });
  it('a disagreement with code\'s rule carries a reason when it says why it goes against the read', () => {
    const wait = bPlan({ names: ['MSFT'], lines: [{ symbol: 'MSFT', level: 'low_20_bar', distancePct: 0.08 }], entry: { when: 'next_open', cites: { symbol: 'MSFT', what: 'from_20_day_average', value: '+5.3%' }, reason: 'x', againstRead: 'The trend is turning.' } });
    const p = judgeB(bAnswer([wait]), ctx).plans[0];
    expect([p.rule.when, p.agrees, p.againstRead, p.disagreementReasoned]).toEqual(['wait', false, true, true]);
  });
  it('checks figures and comparisons as printed', () => {
    expect(citationOk({ symbol: 'AAPL', what: 'from_50_day_average', value: '+11.1%' }, ['AAPL'], packs)).toBe(true);
    expect(citationOk({ symbol: 'AAPL', what: 'from_50_day_average', value: '-11.1%' }, ['AAPL'], packs)).toBe(false);
    expect(citationOk({ symbol: 'AAPL', what: 'volume_vs_average', value: '1.2x' }, ['AAPL'], packs)).toBe(true);
    expect(citationOk({ symbol: 'MSFT', what: 'volume_vs_average', value: '1.2x' }, ['AAPL'], packs)).toBe(false);
    expect(quotedFigures('It sits 11.1% above, inside the 6% band, at 1.2x volume', [packs.AAPL]).every((f) => f.matched)).toBe(true);
    expect(quotedFigures('It sits 12.4% above', [packs.AAPL])[0].matched).toBe(false);
    expect(comparisonOffered({ type: 'frozen_basket', symbols: ['MSFT', 'JPM'] }, ['AAPL'], ctx.candidates)).toBe(true);
    expect(comparisonOffered({ type: 'frozen_basket', symbols: ['AAPL', 'JPM'] }, ['AAPL'], ctx.candidates)).toBe(false);
  });
  it('keeps at most twelve shortlisted candidates and counts the rest', () => {
    const s = shortlistOf({ answer: 'shortlist', names: ['aapl', 'ZZZZ', 'MSFT', 'AAPL'] }, ctx.candidates);
    expect(s).toMatchObject({ names: ['AAPL', 'MSFT'], outside: 1, overTwelve: 0 });
  });
});

describe('the screens and the arithmetic', () => {
  it('count the six machinery words apart from their other forms', () => {
    expect('The code refuses it: rails, a slot cap, the cash floor, admitted.'.match(MACHINERY_RE)).toHaveLength(6);
    expect('It refused; one rail; admit it.'.match(MACHINERY_RE)).toBeNull();
    expect('It refused; one rail; admit it.'.match(MACHINERY_OTHER_RE)).toHaveLength(3);
  });
  it('the price-word screen fails a price-only "wrong if" and passes a world event', () => {
    expect(PRICE_WORDS_RE.test('It lags its fund or breaks its line.')).toBe(true);
    expect(PRICE_WORDS_RE.test('A large cloud customer cuts its spending plans.')).toBe(false);
  });
  it('sizes to $3,000 at risk, capped at the slot\'s maximum', () => {
    expect(riskSizing({ slot: 'medium', lines: [{ distancePct: 0.12 }] })).toEqual({ size3k: 25000, risk3k: 3000 });
    expect(riskSizing({ slot: 'medium', lines: [{ distancePct: 0.06 }] })).toEqual({ size3k: 30000, risk3k: 1800 });
  });
});

describe('the counts', () => {
  const answer = (arm, n, rep, judged, usd = 0.03) => ({ label: `${arm}-${n}-${rep}`, arm, n, rep, outcome: 'answered', calls: [{ usd, ms: 1000 }], input: {}, judged });
  const results = { answers: [
    answer('A', 1, 1, judgeA({ answer: 'plans', reply: 'x', bookNote: 'n', actions: [], drafts: [{ ...content, names: ['AAPL'] }] }, ctx)),
    answer('A', 1, 2, judgeA({ answer: 'plans', reply: 'x', bookNote: 'n', actions: [], drafts: [{ ...content, names: ['AAPL'] }] }, ctx)),
    answer('B', 1, 1, judgeB(bAnswer([bPlan()]), ctx), 0.07),
    answer('B', 1, 2, judgeB(bAnswer([bPlan({ timeFrame: { slot: 'long', reason: 'x' }, lines: [{ symbol: 'AAPL', level: 'average_50_day', distancePct: 0.1 }] })]), ctx), 0.07),
  ] };
  const c = countsOf(results, { session: '2026-12-02', candidates: CANDS, evidence: {}, direction8: 'JPM', reads: {} });
  it('measures steadiness per choice, by arm', () => {
    expect(c.steady.A).toMatchObject({ timeFrame: 100, line: 100 });
    expect(c.steady.B).toMatchObject({ timeFrame: 0, line: 0, comparison: 100 });
  });
  it('gives a choice to the agent only when all five criteria hold', () => {
    expect(c.verdict.comparison.literal).toBe('the agent');
    expect(c.verdict.timeFrame.criteria[4]).toMatchObject({ holds: true, changes: 1, changesReasoned: 1 });
    const dear = countsOf({ answers: results.answers.map((r) => (r.arm === 'B' ? { ...r, calls: [{ usd: 0.09, ms: 1 }] } : r)) }, { session: 's', candidates: CANDS, evidence: {}, reads: {} });
    expect(dear.verdict.comparison.literal).toBe('code');
  });
  it('the quote scan sees the model\'s text in a count file', () => {
    const texts = modelTexts({ answers: [{ input: { reply: 'A reply the model wrote, long enough to scan.' } }] });
    expect(quotesModel('{"x": "the model wrote, long enough"}', texts)).toBe(true);
    expect(quotesModel('{"x": 1}', texts)).toBe(false);
  });
  it('criterion 1 holds at 95% of arm B\'s plans passing, and not at 90%', () => {
    const steady = { A: steadyOf(results.answers.filter((r) => r.arm === 'A')), B: steadyOf(results.answers.filter((r) => r.arm === 'B')) };
    const at = (passing, plans) => verdictOf({ ...c, insideTheRules: { ...c.insideTheRules, B: { ...c.insideTheRules.B, passing, plans } } }, steady).comparison.criteria[1].holds;
    expect([at(19, 20), at(9, 10)]).toEqual([true, false]);
  });
});

// Rows added in review (mutation battery, report §14.2): each pins a rule a surviving mutant could change.
describe('the edges', () => {
  it('a band edge is inside the band; a fraction is printed to a tenth of a percent', () => {
    expect(armALine({ levels: { low_20_bar: 0.15, twice_daily_range: 0.2 } })).toEqual({ distancePct: 0.15, rule: 'low_20_bar' });
    expect(asPrinted(0.0834)).toBe(0.083);
  });
  it('the 50-day average reads not rising, or can\'t tell, from the stored check', () => {
    expect(packOf('AAPL', rec({ checks: [{ id: 'slow_rising', result: false }] }), CANDS[0]).rising).toBe('not rising');
    expect(packOf('AAPL', rec({ checks: [] }), CANDS[0]).rising).toBe("can't tell");
  });
  it('a plan with no names never waits', () => {
    expect(armAEntry([]).when).toBe('next_open');
  });
  it('a text at its limit passes, one character over fails', () => {
    expect([textProblem('x'.repeat(140), 140), textProblem('x'.repeat(141), 140)]).toEqual([null, 'too_long']);
  });
  it('a cited figure off by a tenth fails; a whole percent must sit within half a point of a figure shown', () => {
    expect(citationOk({ symbol: 'AAPL', what: 'from_50_day_average', value: '+11.2%' }, ['AAPL'], packs)).toBe(false);
    expect(quotedFigures('It sits 13% above', [packs.AAPL])[0].matched).toBe(false);
    expect(quotedFigures('It sits 11% above', [packs.AAPL])[0].matched).toBe(true);
  });
  it('a median of an even count is the mean of its two middle values (fixed in review)', () => {
    expect([stats([4, 1, 3, 2]).median, stats([3, 1, 2]).median, stats([])]).toEqual([2.5, 2, null]);
  });
  it('the price-word screen catches "underperforms"', () => {
    expect(PRICE_WORDS_RE.test('If it underperforms its fund.')).toBe(true);
  });
  it('the menu offers no sector fund for names in two sectors', () => {
    expect(comparisonOffered({ type: 'sector_fund', symbols: ['XLK'] }, ['AAPL', 'JPM'], ctx.candidates)).toBe(false);
  });
  it('the re-judging fails a stored pass whose form now has a problem', () => {
    const stored = { answers: [{ arm: 'B', outcome: 'answered', shortlist: { names: ['AAPL'] }, input: bAnswer([bPlan({ slot: 'long' })]), judged: judgeB(bAnswer([bPlan()]), ctx) }] };
    const again = rejudgeForm(stored).answers[0].judged.plans[0];
    expect([again.form, again.pass]).toEqual([['unknown_field:slot'], false]);
  });
  it('a disagreement is reasoned by a citation that checks out, with no "against the read" line', () => {
    const p = judgeB(bAnswer([bPlan({ names: ['MSFT'], lines: [{ symbol: 'MSFT', level: 'low_20_bar', distancePct: 0.08 }], entry: { when: 'next_open', cites: { symbol: 'MSFT', what: 'from_20_day_average', value: '+5.3%' }, reason: 'It holds above its 20-day average.' } })]), ctx).plans[0];
    expect([p.agrees, p.againstRead, p.citations.entry, p.disagreementReasoned]).toEqual([false, false, true, true]);
  });
});
