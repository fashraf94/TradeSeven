// api/_utils/planPicture/steps.test.js
//
// Pilot build S3 — THE STEPS, letter for letter. Each world of __fixtures__/worlds.js runs the whole way, database to
// answer, and its steps are held against sentences typed here; the bars' arithmetic is in the fixtures' headers. Then the
// steps no stored row can reach are held on the pure function, from a real row with one thing changed.

import { describe, it, expect, vi } from 'vitest';

vi.mock('./mode.js', () => ({ PLAN_PICTURE_MODE: 'on', planPictureIsOn: () => true }));
// Some rows draw every world: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 20_000 });

import { FAMILIES, PLAYER, S, MADE_OF, answerOfWorld, docsOf, otherPlan, otherRow, put, readOfWorld, rowPathOf, worldOf } from './__fixtures__/worlds.js';
import { stepsHeldOf } from './held.js';
import { readPatternReplay, readPlanPicture } from './reader.js';
import { LEVELS_WORDS_WRITTEN_FOR, PATTERNS_BUILT, READINGS, playsOf, stepsOf } from './steps.js';
import { LEVELS_WHY, PATTERNS, PLAY_THE_PATTERN, filled } from './source.js';
import { FROM, WHY } from './model.js';

const pictureFor = async (name, more) => { const w = worldOf(name, more); return (await readPlanPicture(() => w.db, { uid: PLAYER, plan: w.plan })).picture; };
const AFTER = 'Comes after the step before it.';
const trend = (sma20, sma50) => [true, `Its 20-day average (${sma20}) is above its 50-day average (${sma50}).`];
const rising = (sma50) => [true, `The 50-day average is ${sma50}, up from $91.55 five sessions ago.`];
const T = [trend('$97.55', '$93.05'), rising('$93.05')];
const OVER = [trend('$97.63', '$93.08'), rising('$93.08')];
const DIP = (average) => [true, `On Thu Dec 17 its low was $97.51, at or under the average (${average}).`];
const UNDER = [true, 'On Fri Dec 18 it closed at $90.20, at or under the average ($95.10).'];
const BEATS = [true, 'Over 20 sessions it moved +3.51%. Its sector fund moved +0.20%.'];
const TURNED = [true, 'On Mon Dec 21 it closed at $97.30, above the average ($95.05).'];
const ADDS = [true, 'Your plans do not cover Technology.'];
// THE CONTRARIAN'S WORDS ARE DRAFTS, spelled in one test (the constants file's own). Typed here are the numbers, and which line says them
const CT = PLAY_THE_PATTERN.patterns.failed_breakdown_reclaim;
const NIGHT_IN_WORDS = 'Mon Dec 21';
const dipped = (low, floor) => [true, put(CT.steps[0].holds, { day: NIGHT_IN_WORDS, low, floor })];
const back = (close, floor) => [true, put(CT.steps[1].holds, { close, floor })];
const active = (multiple) => [true, put(CT.steps[2].holds, { volume_multiple: multiple, volume_floor: '1.2' })];
const NOT_BACK = put(CT.steps[1].not, { day: NIGHT_IN_WORDS, close: '$49.70', floor: '$49.80' });
const QUIET = put(CT.steps[2].not, { day: NIGHT_IN_WORDS, volume_multiple: '1.1', volume_floor: '1.2' });
const NOT_UNDER = put(CT.steps[0].not, { day: NIGHT_IN_WORDS, low: '$49.90', floor: '$49.80' });
/** Why a stop has no target, by family, typed: the scan's two names for it. */
const [NO_TARGET_WHY, NO_AVERAGE_WHY] = ['prior_high_not_above_close', 'average_not_above_close'];

/** world → the pattern that plays, the last step to show, and each step's `holds` and sentence. */
const EXPECTED = {
  T1: ['pullback_resume', 6, [...T, DIP('$97.55'), [true, 'It closed at $100.40, above the average ($97.55).'], [true, 'The close ($100.40) is at or under my limit of $103.66.'],
    [true, 'Stop $96.75: just under the dip\'s low. Target $108.40: the 20-session high.']]],
  T2: ['pullback_resume', 6, [...OVER, DIP('$97.63'), [true, 'It closed at $102.00, above the average ($97.63).'], [true, 'The close ($102.00) is at or under my limit of $103.64.'],
    [true, 'Stop $96.76: just under the dip\'s low. No target: it already closed at or above its 20-session high ($101.60).']]],
  T3: ['breakout', 6, [...OVER, [true, 'It closed at $102.00, at or above its 20-session high ($101.60).'], [true, 'Volume was 2.0 times its usual. A breakout needs at least 1.5.'],
    [true, 'The close ($102.00) is at or under my limit of $103.53.'], [null, 'This pattern has no stop and target rule yet.']]],
  T4: ['pullback_resume', 3, [...T, [false, 'Not yet. Its lowest low of the last three sessions is $98.30, above the average ($97.55).'], [null, AFTER], [null, AFTER], [null, 'Not set.']]],
  T5: ['breakout', 4, [...OVER, [true, 'It closed at $102.00, at or above its 20-session high ($101.60).'], [false, 'Not yet. Volume was 1.4 times its usual. A breakout needs at least 1.5.'], [null, AFTER], [null, 'Not set.']]],
  T6: ['breakout', 5, [trend('$97.83', '$93.16'), rising('$93.16'), [true, 'It closed at $106.00, at or above its 20-session high ($101.60).'], [true, 'Volume was 2.0 times its usual. A breakout needs at least 1.5.'],
    [false, 'Not yet. The close ($106.00) is above my limit of $104.30. I do not chase.'], [null, 'Not set.']]],
  T6p: ['pullback_resume', 5, [trend('$97.78', '$93.14'), rising('$93.14'), DIP('$97.78'), [true, 'It closed at $105.00, above the average ($97.78).'],
    [false, 'Not yet. The close ($105.00) is above my limit of $104.22. I do not chase.'], [null, 'Not set.']]],
  T6b: ['pullback_resume', 5, [trend('$97.83', '$93.16'), rising('$93.16'), DIP('$97.83'), [true, 'It closed at $106.00, above the average ($97.83).'],
    [false, 'Not yet. The close ($106.00) is above my limit of $104.41. I do not chase.'], [null, 'Not set.']]],
  T9: ['pullback_resume', 6, [trend('$2.91', '$2.76'), [true, 'The 50-day average is $2.76, up from $2.71 five sessions ago.'], [true, 'On Thu Dec 17 its low was $2.48, at or under the average ($2.91).'],
    [true, 'It closed at $3.00, above the average ($2.91).'], [true, 'The close ($3.00) is at or under my limit of $23.91.'], [false, 'Not set. The numbers of Mon Dec 21 give no stop and target.']]],
  D1: ['first_close_above_average', 5, [UNDER, BEATS, TURNED, ADDS, [true, 'Stop $91.65: the average less one usual day\'s range. Target $104.00: the 20-session high.']]],
  D2: ['first_close_above_average', 5, [UNDER, BEATS, TURNED, ADDS, [true, 'Stop $91.65: the average less one usual day\'s range. No target: it already closed at or above its 20-session high ($95.50).']]],
  D4: ['first_close_above_average', 3, [UNDER, [true, 'Over 20 sessions it moved +0.96%. Its sector fund moved +0.20%.'], [false, 'Not yet. On Mon Dec 21 it closed at $94.90, at or under the average ($95.00).'], [null, AFTER], [null, 'Not set.']]],
  D4a: ['first_close_above_average', 3, [[false, 'Not now. On Fri Dec 18 it closed at $96.20, already above the average ($95.22).'], [null, AFTER], [null, AFTER], [null, AFTER], [null, 'Not set.']]],
  D8: ['first_close_above_average', 5, [[true, 'On Fri Dec 18 it closed at $2.02, at or under the average ($2.51).'], [true, 'Over 20 sessions it moved +8.33%. Its sector fund moved +0.20%.'],
    [true, 'On Mon Dec 21 it closed at $2.60, above the average ($2.50).'], ADDS, [false, 'Not set. The numbers of Mon Dec 21 give no stop and target.']]],
  R1: ['failed_breakdown_reclaim', 4, [dipped('$48.30', '$49.80'), back('$50.10', '$49.80'), active('1.3'), [true, put(CT.steps[3].holds, { stop: '$47.98', target: '$53.81' })]]],
  R2: ['failed_breakdown_reclaim', 4, [dipped('$47.30', '$47.40'), back('$49.50', '$47.40'), active('1.3'), [true, put(CT.noTarget, { stop: '$46.98', average_20: '$49.03' })]]],
  R9: ['failed_breakdown_reclaim', 4, [dipped('$2.00', '$2.51'), back('$2.70', '$2.51'), active('1.3'), [false, 'Not set. The numbers of Mon Dec 21 give no stop and target.']]],
  B2: ['failed_breakdown_reclaim', 2, [dipped('$48.30', '$49.80'), [false, NOT_BACK], [null, AFTER], [null, 'Not set.']]],
  B3: ['failed_breakdown_reclaim', 3, [dipped('$48.30', '$49.80'), back('$50.10', '$49.80'), [false, QUIET], [null, 'Not set.']]],
};
/** world → the stop and the target drawn, or why each is not there. */
const NEITHER = (why) => [why, why];
const DRAWN_LEVELS = {
  T1: ['$96.75', '$108.40'], T2: ['$96.76', NO_TARGET_WHY], T3: NEITHER(LEVELS_WHY.breakout), T4: NEITHER(WHY.stepBefore), T5: NEITHER(WHY.stepBefore), T6: NEITHER(WHY.stepBefore), T6p: NEITHER(WHY.stepBefore), T6b: NEITHER(WHY.stepBefore),
  T9: NEITHER(LEVELS_WHY.none), D1: ['$91.65', '$104.00'], D2: ['$91.65', NO_TARGET_WHY], D4: NEITHER(WHY.stepBefore), D4a: NEITHER(WHY.stepBefore), D8: NEITHER(LEVELS_WHY.none),
  R1: ['$47.98', '$53.81'], R2: ['$46.98', NO_AVERAGE_WHY], R9: NEITHER(LEVELS_WHY.none), B2: NEITHER(WHY.stepBefore), B3: NEITHER(WHY.stepBefore),
};
const HEADINGS = {
  pullback_resume: ['The trend is up', 'The 50-day is rising', 'It dipped to its 20-day average', 'It closed back above', 'It is not stretched', 'That sets the stop and the target'],
  breakout: ['The trend is up', 'The 50-day is rising', 'It closed at a 20-session high', 'On active volume', 'It is not stretched', 'Stop and target'],
  first_close_above_average: ['It was under its 50-day average', 'It beats its sector', 'It closed back above', 'It adds a sector you do not cover', 'That sets the stop and the target'],
  failed_breakdown_reclaim: CT.steps.map((s) => s.heading),
};
const CHECKS = {
  pullback_resume: ['regime_stack', 'slow_rising', 'pullback_touch', 'pullback_close', 'extension', 'levels'],
  breakout: ['regime_stack', 'slow_rising', 'breakout_close', 'breakout_volume', 'extension', 'levels'],
  first_close_above_average: ['prior_close_at_or_under_average', 'ahead_of_sector_fund', 'close_above_average', 'cover', 'levels'],
  failed_breakdown_reclaim: ['undercut', 'reclaim', 'volume_floor', 'levels'],
};

/** What a line says that its numbers do not: every digit left once each number's text is taken out, and the template's own. */
const digitsLeft = (line, numbers) => Object.values(numbers).map((n) => n.text).sort((a, b) => b.length - a.length).reduce((t, x) => t.split(x).join(''), line).match(/\d+/g) ?? [];

describe('each step, from its stored world to its sentence', () => {
  it.each(Object.keys(EXPECTED))('%s', async (name) => {
    const p = await pictureFor(name);
    const [pattern, through, steps] = EXPECTED[name];
    expect([p.pattern, p.through]).toEqual([pattern, through]);
    expect(p.steps.map((s) => [s.holds, s.line])).toEqual(steps);
    expect(p.steps.map((s) => s.heading)).toEqual(HEADINGS[pattern]);
    expect(p.steps.map((s) => s.check)).toEqual(CHECKS[pattern]);
    expect(p.steps.map((s) => s.number)).toEqual(steps.map((_, i) => i + 1));
    // the steps speak, so the archetype's sentence is not said beside them
    expect(p.line).toBeNull();
    // the archetype's last step is the first that does not hold, or the last of all (D4a: an earlier one does not hold)
    const stops = p.steps.findIndex((s) => s.holds !== true) + 1;
    expect(name === 'D4a' ? [stops, through] : [stops === 0 ? p.steps.length : stops, through]).toEqual(name === 'D4a' ? [1, 3] : [through, through]);
  });
  it('two patterns on one found night: Pullback and Resume plays, as T2 does, and the second is a sentence of its own; no other night says it', async () => {
    const [a, b] = [await pictureFor('T2b'), await pictureFor('T2')];
    expect([a.pattern, a.through, a.steps]).toEqual([b.pattern, b.through, b.steps]);
    expect(a.sameDayBreakout).toBe('It also broke out on the same day.');
    for (const name of Object.keys(MADE_OF)) {
      const w = worldOf(name);
      const { picture } = await readPlanPicture(() => w.db, { uid: PLAYER, plan: w.plan });
      // the archetype read's own sentence is the control: it says so on the same nights, in its joined form
      const said = (await readOfWorld(w)).stocks[0].line ?? '';
      expect([name, (picture.sameDayBreakout ?? null) !== null]).toEqual([name, said.includes('and a breakout on the same day')]);
    }
  });
});

describe('the stop and the target drawn, and why a step says what it says', () => {
  it.each(Object.keys(EXPECTED))('%s', async (name) => {
    const p = await pictureFor(name);
    const docs = docsOf(MADE_OF[name]);
    const { levels: stored } = docs[rowPathOf(docs)];
    for (const [i, k] of ['stop', 'target'].entries()) {
      const want = DRAWN_LEVELS[name][i];
      const drawn = want.startsWith('$');
      // a number is the row's own of that name; without one the reason stands alone
      expect([k, p.levels[k]]).toEqual([k, drawn ? { value: stored[k], text: want, why: null } : { value: null, text: null, why: want }]);
    }
    const last = p.steps.at(-1);
    for (const s of p.steps) {
      const why = s.holds === true ? null : s === last ? p.levels.stop.why : s.holds === false ? null : WHY.afterAStep;
      // a judged step names its day whether it holds or not; one not judged, and a stop and target not set, name none
      expect([s.number, s.why, s.day !== null]).toEqual([s.number, why, s.holds === true || (s.holds === false && s !== last)]);
    }
  });
  it('the reasons are six different names', () => {
    expect(new Set([LEVELS_WHY.breakout, LEVELS_WHY.none, NO_TARGET_WHY, NO_AVERAGE_WHY, WHY.stepBefore, WHY.afterAStep]).size).toBe(6);
  });
});

describe('every number in a line is in the answer beside it, and is the stored row\'s', () => {
  it.each(Object.keys(EXPECTED))('%s', async (name) => {
    const p = await pictureFor(name);
    const docs = docsOf(MADE_OF[name]);
    const row = docs[rowPathOf(docs)];
    const f = p.family;
    const stored = {
      close: row.readings[`${f}/close`].value, sma20: row.readings['tf1/sma20']?.value, sma50: row.readings[`${f}/sma50`]?.value, sma50_5ago: row.readings['tf1/sma50_5ago']?.value,
      low3: row.readings['tf1/low3_min']?.value, high20: row.readings[`${f}/high20_prior`]?.value, extension_limit: row.readings['tf1/extension_guard']?.value,
      low: row.readings['ct1/low']?.value, floor: row.readings['ct1/low20_prior']?.value, average_20: row.readings['ct1/sma20']?.value,
      close_prev: row.readings['dv1/close_prior']?.value, sma50_prev: row.readings['dv1/sma50_prior']?.value, stock_move_20: row.readings['dv1/move20']?.value, sector_move_20: row.readings['dv1/fund_move20']?.value,
      stop: row.levels?.stop, target: row.levels?.target, low3_day: '2026-12-17', day: S, prev_day: '2026-12-18', sector: 'Technology', volume_floor: f === 'ct1' ? 1.2 : 1.5,
      volume_multiple: f === 'dv1' ? undefined : row.readings[`${f}/volume`].value / row.readings[`${f}/volume_avg20_prior`].value,
    };
    let compared = 0;
    for (const s of p.steps) {
      for (const [n, { value, text, from }] of Object.entries(s.numbers)) {
        if (n === 'volume_multiple') expect(value).toBeCloseTo(stored[n], 10); else expect([n, value]).toEqual([n, stored[n]]);
        expect(s.line).toContain(text);
        expect(from).toBe(['low3_day', 'prev_day'].includes(n) ? FROM.bars : FROM.row);
        compared += 1;
      }
      // what is left of the line's digits is its own words' ("20-day", "50-day", "20 sessions")
      expect(digitsLeft(s.line, s.numbers).filter((d) => !['20', '50'].includes(d))).toEqual([]);
      // a step not judged says no number, and one that is judged names the day it rests on
      if (s.holds === null) expect([s.numbers, s.day]).toEqual([{}, null]);
    }
    expect(compared).toBeGreaterThan(name === 'D4a' ? 1 : name === 'B2' ? 4 : 5);
  });
  it('the day a step rests on: tonight, the dip\'s own day, or yesterday', async () => {
    expect((await pictureFor('T1')).steps.map((s) => s.day)).toEqual([S, S, '2026-12-17', S, S, S]);
    expect((await pictureFor('D1')).steps.map((s) => s.day)).toEqual(['2026-12-18', S, S, S, S]);
    // the Contrarian's four are all the night's own: the dip and the close back are one session's
    expect((await pictureFor('R1')).steps.map((s) => s.day)).toEqual([S, S, S, S]);
    expect((await pictureFor('T9')).steps.at(-1).day).toBeNull();
  });
});

describe('the player\'s other plans', () => {
  const covered = { docs: { ...otherPlan('plan-2', 'AAPL'), ...otherRow('AAPL') } };
  const unread = { docs: otherPlan('plan-2', 'ORCL') };
  it('a sector another followed plan covers (D3): the pattern plays as far as the sector step, which does not hold', async () => {
    const p = await pictureFor('D1', covered);
    expect([p.state, p.pattern, p.through]).toEqual(['nothing_yet', 'first_close_above_average', 4]);
    expect(p.steps.map((s) => [s.holds, s.line])).toEqual([UNDER, BEATS, TURNED, [false, 'Your plans already cover Technology.'], [null, 'Not set.']]);
    expect([p.levels.stop.why, p.levels.target.why]).toEqual([WHY.stepBefore, WHY.stepBefore]);
  });
  it('another followed plan whose sector could not be read: "not judged", and the sector step is not known, never "holds"', async () => {
    const p = await pictureFor('D1', unread);
    expect([p.state, p.pattern, p.through, p.line]).toEqual(['not_judged', 'first_close_above_average', 4, 'Not judged on Mon Dec 21. A reading is missing: the sector of another plan you follow.']);
    expect(p.steps.map((s) => [s.holds, s.why])).toEqual([[true, null], [true, null], [true, null], [null, WHY.coverNotKnown], [null, WHY.stepBefore]]);
    // it says so, of its night, and names no other plan and no sector
    expect(p.steps[3]).toMatchObject({ line: 'Not known for Mon Dec 21. The sector of another plan you follow could not be read.', numbers: { day: { value: S, text: 'Mon Dec 21', from: FROM.row } }, day: null });
    expect([p.levels.stop.value, p.levels.target.value]).toEqual([null, null]);
  });
  it('a sector one plan covers is covered, though another plan\'s could not be read', async () => {
    const p = await pictureFor('D1', { docs: { ...covered.docs, ...otherPlan('plan-3', 'ORCL') } });
    expect([p.state, p.through, p.steps[3].holds, p.steps[3].line, p.steps[3].why]).toEqual(['nothing_yet', 4, false, 'Your plans already cover Technology.', null]);
  });
  /** A world asked as a finished form that is not followed yet, beside the same world asked as the plan it would make. */
  const asForm = async (name, more) => {
    const w = worldOf(name, more);
    const { picture } = await readPlanPicture(() => w.db, { uid: PLAYER, session: w.session });
    expect(picture).toEqual(await pictureFor(name, more));
    return picture;
  };
  it('a form not followed yet, found with levels: the sector step is judged, and it plays through to its stop and target', async () => {
    const p = await asForm('D1');
    expect([p.state, p.pattern, p.through]).toEqual(['found', 'first_close_above_average', 5]);
    expect(p.steps.map((s) => [s.holds, s.line])).toEqual([UNDER, BEATS, TURNED, [true, 'Your plans do not cover Technology.'], [true, 'Stop $91.65: the average less one usual day\'s range. Target $104.00: the 20-session high.']]);
    expect([p.levels.stop.text, p.levels.target.text]).toEqual(['$91.65', '$104.00']);
  });
  it('a form not followed yet, found without levels: the last step says the night\'s numbers give none', async () => {
    const p = await asForm('D8');
    expect([p.state, p.through]).toEqual(['found', 5]);
    expect(p.steps.slice(3).map((s) => [s.holds, s.line])).toEqual([[true, 'Your plans do not cover Technology.'], [false, 'Not set. The numbers of Mon Dec 21 give no stop and target.']]);
    expect([p.levels.stop, p.levels.target]).toEqual([{ value: null, text: null, why: LEVELS_WHY.none }, { value: null, text: null, why: LEVELS_WHY.none }]);
  });
  it('a form not followed yet, its sector covered by another plan: it stops at the sector step, with that step\'s ordinary line', async () => {
    const p = await asForm('D1', covered);
    expect([p.state, p.pattern, p.through]).toEqual(['nothing_yet', 'first_close_above_average', 4]);
    expect(p.steps.map((s) => [s.holds, s.line])).toEqual([UNDER, BEATS, TURNED, [false, 'Your plans already cover Technology.'], [null, 'Not set.']]);
    expect([p.levels.stop.why, p.levels.target.why]).toEqual([WHY.stepBefore, WHY.stepBefore]);
  });
  it('a form not followed yet, another plan\'s sector unread: "not judged", and the sector step is not known, never "holds"', async () => {
    const p = await asForm('D1', unread);
    expect([p.state, p.through, p.line]).toEqual(['not_judged', 4, 'Not judged on Mon Dec 21. A reading is missing: the sector of another plan you follow.']);
    expect(p.steps.map((s) => [s.holds, s.line])).toEqual([UNDER, BEATS, TURNED, [null, 'Not known for Mon Dec 21. The sector of another plan you follow could not be read.'], [null, 'Not set.']]);
    expect([p.steps[3].why, p.levels.stop.value, p.levels.target.value]).toEqual([WHY.coverNotKnown, null, null]);
  });
  it('a form on a stock the player already follows a plan on: that plan covers its sector', async () => {
    const p = await asForm('D1', { docs: otherPlan('plan-2', MADE_OF.D1.symbol) });
    expect([p.state, p.through, p.steps[3].holds, p.steps[3].line]).toEqual(['nothing_yet', 4, false, 'Your plans already cover Technology.']);
  });
  it('a form whose sector one plan covers, while another plan\'s could not be read: covered', async () => {
    const p = await asForm('D1', { docs: { ...covered.docs, ...otherPlan('plan-3', 'ORCL') } });
    expect([p.state, p.through, p.steps[3].holds, p.steps[3].line, p.steps[3].why]).toEqual(['nothing_yet', 4, false, 'Your plans already cover Technology.', null]);
  });
  it('no answer says "Not known until you follow this plan.", as a plan or as a form', async () => {
    for (const name of Object.keys(MADE_OF).filter((n) => MADE_OF[n].family === 'dv1')) {
      for (const more of [{}, covered, unread]) expect([name, JSON.stringify(await asForm(name, more))]).toEqual([name, expect.not.stringContaining('until you follow')]);
    }
  });
  it('a form not followed yet of a Trend Follower: every step is judged, for none asks about the player\'s plans', async () => {
    const w = worldOf('T1');
    const { picture: p } = await readPlanPicture(() => w.db, { uid: PLAYER, session: w.session });
    expect(p.steps.map((s) => [s.holds, s.line])).toEqual(EXPECTED.T1[2]);
  });
});

/** stepsOf's inputs for a world's real row, with parts replaced. */
async function pureOf(name, { said: saidOver = {}, row: rowOver = {}, checks = {}, readings = {}, ...over } = {}) {
  const w = worldOf(name);
  const read = await readOfWorld(w);
  const row = structuredClone(w.docs[rowPathOf(w.docs)]);
  Object.assign(row, rowOver);
  for (const [n, value] of Object.entries(readings)) row.readings[n] = { ...row.readings[n], value };
  const said = { ...structuredClone(read.stocks[0]), ...saidOver };
  said.checks = said.checks.map((c) => (Object.hasOwn(checks, c.id) ? { ...c, holds: checks[c.id] } : c));
  return {
    pattern: said.pattern, said, row, family: read.family, cover: read.cover, low3: { value: 97.51, day: '2026-12-17', why: null }, moves: { why: null }, days: { tonight: S, yesterday: '2026-12-18' }, ...over,
  };
}
const linesOf = (r) => r.steps.map((s) => [s.holds, s.line]);

describe('the steps no stored row can reach today, on the pure function', () => {
  it.each([
    ['the averages the other way round', 'T1', { readings: { 'tf1/sma20': 92.98 } }, 0, 'Not now. Its 20-day average ($92.98) is at or under its 50-day ($93.05).'],
    ['the averages equal: at, so not above', 'T1', { readings: { 'tf1/sma20': 93.05 } }, 0, 'Not now. Its 20-day average ($93.05) is at or under its 50-day ($93.05).'],
    ['the 50-day not rising', 'T1', { checks: { slow_rising: false }, readings: { 'tf1/sma50_5ago': 94.4 } }, 1, 'Not now. The 50-day average is $93.05, against $94.40 five sessions ago.'],
    ['no close back above', 'T1', { checks: { pullback_close: false }, readings: { 'tf1/close': 97.4 } }, 3, 'Not yet. It closed at $97.40, at or under the average ($97.55).'],
    ['no 20-session high', 'T3', { checks: { breakout_close: false }, readings: { 'tf1/close': 101.3 } }, 2, 'Not yet. It closed at $101.30, under its 20-session high ($101.60).'],
    ['behind its sector', 'D1', { checks: { ahead_of_sector_fund: false }, readings: { 'dv1/move20': -0.0321, 'dv1/fund_move20': 0.0157 } }, 1, 'Not yet. Over 20 sessions it moved -3.21%. Its sector fund moved +1.57%.'],
    // a night with no dip under the floor plays no pattern (B1), so a player never reads this one
    ['no dip under the floor', 'R1', { checks: { undercut: false }, readings: { 'ct1/low': 49.9 } }, 0, NOT_UNDER],
  ])('%s', async (_what, name, over, at, line) => {
    const r = stepsOf(await pureOf(name, over));
    expect(r.steps[at]).toMatchObject({ holds: false, line, why: null });
    expect(linesOf(r).slice(at + 1)).toEqual([...r.steps.slice(at + 1, -1).map(() => [null, AFTER]), [null, 'Not set.']]);
    expect(r.levels).toEqual({ stop: null, target: null, stopWhy: WHY.stepBefore, targetWhy: WHY.stepBefore });
  });
  it('between them, these rows and the worlds say every line of the four patterns', async () => {
    const templates = PATTERNS_BUILT.flatMap((p) => [...PLAY_THE_PATTERN.patterns[p].steps.flatMap((s) => [s.holds, s.not]), PLAY_THE_PATTERN.patterns[p].noTarget]).filter(Boolean);
    const said = [...Object.values(EXPECTED).flatMap(([, , steps]) => steps.map(([, line]) => line)), 'Your plans already cover Technology.',
      'Not now. Its 20-day average ($92.98) is at or under its 50-day ($93.05).', 'Not now. The 50-day average is $93.05, against $94.40 five sessions ago.', 'Not yet. It closed at $97.40, at or under the average ($97.55).',
      'Not yet. It closed at $101.30, under its 20-session high ($101.60).', 'Not yet. Over 20 sessions it moved -3.21%. Its sector fund moved +1.57%.', NOT_UNDER];
    const asRegex = (t) => new RegExp(`^${t.split(/\{\w+\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+?')}$`);
    expect(templates.length).toBeGreaterThan(30);
    expect(templates.filter((t) => !said.some((l) => asRegex(t).test(l)))).toEqual([]);
  });
  it('a split across the last three lows: that step says so, and what follows is not judged', async () => {
    const r = stepsOf(await pureOf('T1', { low3: { value: null, day: null, why: WHY.splitInWindow } }));
    expect(r.steps[2]).toEqual({ number: 3, check: 'pullback_touch', heading: 'It dipped to its 20-day average', holds: null, why: WHY.splitInWindow, day: null, numbers: {}, line: PLAY_THE_PATTERN.shared.splitInWindow });
    expect(r.steps[2].line).toBe('Not available: a stock split falls inside the price window.');
    expect(linesOf(r).slice(3)).toEqual([[null, AFTER], [null, AFTER], [null, 'Not set.']]);
    expect([r.levels.stop, r.levels.target]).toEqual([null, null]);
  });
  it('a split across either\'s 20 sessions: the sector fund step says so', async () => {
    const r = stepsOf(await pureOf('D1', { moves: { why: WHY.splitInWindow } }));
    expect(linesOf(r)).toEqual([UNDER, [null, 'Not available: a stock split falls inside the price window.'], [null, AFTER], [null, AFTER], [null, 'Not set.']]);
    // a fund not drawn for another reason hides nothing: the row's two moves stand
    expect(linesOf(stepsOf(await pureOf('D1', { moves: { why: 'missing_bar' } })))[1]).toEqual(BEATS);
  });
  it('a row that lacks what a step needs is never half said', async () => {
    expect(stepsOf(await pureOf('T1', { readings: { 'tf1/sma50_5ago': null } }))).toEqual({ ok: false });
    expect(stepsOf(await pureOf('T1', { readings: { 'tf1/sma20': null } }))).toEqual({ ok: false });
    expect(stepsOf(await pureOf('T1', { checks: { slow_rising: undefined } }))).toEqual({ ok: false });
    expect(stepsOf(await pureOf('D1', { readings: { 'dv1/move20': null } }))).toEqual({ ok: false });
    expect(stepsOf(await pureOf('T3', { readings: { 'tf1/volume_avg20_prior': null } }))).toEqual({ ok: false });
    expect(stepsOf(await pureOf('T2', { readings: { 'tf1/high20_prior': null } }))).toEqual({ ok: false });
    // the Contrarian's: each number of each of its lines, and each of its checks
    for (const name of ['ct1/low', 'ct1/low20_prior', 'ct1/close', 'ct1/volume', 'ct1/volume_avg20_prior', 'ct1/volume_floor']) expect(stepsOf(await pureOf('R1', { readings: { [name]: null } })), name).toEqual({ ok: false });
    expect(stepsOf(await pureOf('R2', { readings: { 'ct1/sma20': null } }))).toEqual({ ok: false });
    for (const check of ['undercut', 'reclaim', 'volume_floor']) expect(stepsOf(await pureOf('R1', { checks: { [check]: undefined } })), check).toEqual({ ok: false });
  });
  it('the Contrarian\'s volume step reads the row\'s own check: were its numbers a last digit off it, the line would still say what the check found', async () => {
    // the check holds, and the two numbers divide to 1.19; and the other way round
    expect(linesOf(stepsOf(await pureOf('R1', { readings: { 'ct1/volume': 1_190_000 } })))[2]).toEqual(active('1.2'));
    expect(linesOf(stepsOf(await pureOf('B3', { readings: { 'ct1/volume': 1_200_000 } })))[2]).toEqual([false, QUIET]);
    // further off than that the row contradicts itself, and nothing is said
    expect(stepsOf(await pureOf('B3', { readings: { 'ct1/volume': 1_300_000 } }))).toEqual({ ok: false });
  });
});

describe('the levels rule is pinned', () => {
  it('the words were written for the three rules the scan stores today', async () => {
    const rows = ['T1', 'D1', 'R1'].map((n) => { const d = docsOf(MADE_OF[n]); return d[rowPathOf(d)]; });
    expect(LEVELS_WORDS_WRITTEN_FOR).toEqual({ tf1: 'pullback-resume-levels/v0.1', dv1: 'first-close-above-levels/v0.1', ct1: 'failed-breakdown-levels/v0.1' });
    expect(rows.map((r) => [r.scan.levelsRule, r.levels.rule])).toEqual([['pullback-resume-levels/v0.1', 'pullback-resume-levels/v0.1'], ['first-close-above-levels/v0.1', 'first-close-above-levels/v0.1'], ['failed-breakdown-levels/v0.1', 'failed-breakdown-levels/v0.1']]);
  });
  it.each([['T1', 'pullback-resume-levels/v0.2'], ['D1', 'first-close-above-levels/v0.2'], ['T9', 'pullback-resume-levels/v0.2'], ['T4', 'pullback-resume-levels/v0.2'], ['R1', 'failed-breakdown-levels/v0.2'], ['R9', 'failed-breakdown-levels/v0.2'], ['B2', 'failed-breakdown-levels/v0.2'], ['R1', 'pullback-resume-levels/v0.1']])('%s on %s: the last step is not available, by name, and no stop or target is handed on', async (name, rule) => {
    const pure = await pureOf(name);
    const scan = { ...pure.row.scan, levelsRule: rule };
    const before = linesOf(stepsOf(pure)).slice(0, -1);
    for (const row of [{ ...pure.row, scan }, ...(pure.row.levels ? [{ ...pure.row, levels: { ...pure.row.levels, rule } }, { ...pure.row, scan, levels: { ...pure.row.levels, rule } }] : [])]) {
      const r = stepsOf({ ...pure, row });
      expect(r.steps.at(-1)).toMatchObject({ holds: null, why: WHY.levelsRuleNotKnown, line: 'Not set. The stop and target cannot be shown for Mon Dec 21.', numbers: { day: { value: S, text: 'Mon Dec 21', from: FROM.row } }, day: null });
      expect(r.levels).toEqual({ stop: null, target: null, stopWhy: WHY.levelsRuleNotKnown, targetWhy: WHY.levelsRuleNotKnown });
      expect(linesOf(r).slice(0, -1)).toEqual(before);
    }
  });
});

describe('a family the read has a mapping for never stops the page or the panel', () => {
  // The archetype's read is the panel's too, and the panel is not dark. A family registered there and not here would stop
  // the picture and the panel's pattern with an error on its first row
  it('each has its numbers, its levels\' words, its patterns\' steps and a world of every one of its codes; each world gives a picture, a count and a replay\'s answer', async () => {
    expect([Object.keys(READINGS), Object.keys(LEVELS_WORDS_WRITTEN_FOR)]).toEqual([Object.keys(FAMILIES), Object.keys(FAMILIES)]);
    const seen = Object.fromEntries(Object.keys(FAMILIES).map((family) => [family, new Set()]));
    for (const name of Object.keys(MADE_OF)) {
      const w = worldOf(name);
      const answer = await answerOfWorld(w);
      const [said] = answer.read.stocks;
      if (said.code !== null) seen[MADE_OF[name].family].add(said.code);
      if (said.pattern !== null) expect(PATTERNS_BUILT, name).toContain(said.pattern);
      const { picture } = await readPlanPicture(() => w.db, { uid: PLAYER, plan: w.plan });
      expect([typeof picture.state, typeof stepsHeldOf(answer).replay], name).toEqual(['string', 'boolean']);
      expect(typeof (await readPatternReplay(() => w.db, { uid: PLAYER, plan: w.plan, startDay: S, todayEt: '2026-12-22' })).ok, name).toBe('boolean');
    }
    // D3 is a found setup beside another plan of its sector: it is in the rows above
    for (const [family, { codes }] of Object.entries(FAMILIES)) expect([family, codes.filter((code) => !seen[family].has(code))]).toEqual([family, family === 'dv1' ? ['D3'] : []]);
  });
});

describe('which pattern plays', () => {
  it('is the archetype read\'s own; the one "not judged" that plays is the sector that could not be read', () => {
    const said = (over) => ({ pattern: null, lastStep: null, reason: null, ...over });
    expect(playsOf(said({ pattern: 'breakout', lastStep: 4 }))).toEqual({ pattern: 'breakout', through: 4 });
    expect(playsOf(said({ reason: 'cover_not_known' }))).toEqual({ pattern: 'first_close_above_average', through: 4 });
    for (const reason of ['regime', 'split_in_window', 'row_not_understood', null]) expect(playsOf(said({ reason }))).toEqual({ pattern: null, through: null });
  });
  it('every pattern the lines file has is built', () => {
    expect(PATTERNS_BUILT).toEqual([PATTERNS.pullback, PATTERNS.breakout, PATTERNS.firstCloseAbove, PATTERNS.failedBreakdown]);
    expect(Object.keys(PLAY_THE_PATTERN.patterns).filter((p) => !PATTERNS_BUILT.includes(p))).toEqual([]);
  });
  it('a line whose placeholder no step hands in is refused, never printed with a hole', () => {
    expect(() => filled('A {nothing} here.', {})).toThrow();
  });
});
