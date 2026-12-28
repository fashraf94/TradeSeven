// api/_utils/planPicture/held.test.js
//
// Monitoring in tabs, the server half, Part E: how far the pattern holds, from the stored row alone, held equal to the
// picture's own steps for the same plan and night over every stored world; and the one rule for whether the replay answers.

import { describe, it, expect, vi } from 'vitest';

vi.mock('./mode.js', () => ({ PLAN_PICTURE_MODE: 'on', planPictureIsOn: () => true }));
// It draws every world: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 20_000 });

import { MADE_OF, PLAYER, S, answerOfWorld, caseFoundOn, laterWorld, makeScanDb, otherPlan, otherRow, worldOf } from './__fixtures__/worlds.js';
import { replayCodeOf, stepsHeldOf } from './held.js';
import { REFUSALS } from './model.js';
import { readPlanPicture } from './reader.js';
import { PLAY_THE_PATTERN } from './source.js';

const pictureOfWorld = async (w) => (await readPlanPicture(() => w.db, { uid: PLAYER, plan: w.plan })).picture;
/** What the picture's own steps say, in the panel's shape. */
const saidBy = ({ night, title, steps }) => {
  const next = steps.find((s) => s.holds !== true);
  return { night, title, held: steps.filter((s) => s.holds === true).length, of: steps.length, step: next ? { number: next.number, heading: next.heading, why: next.why, line: next.line } : null };
};
const COVERED = { ...otherPlan('plan-2', 'MSFT'), ...otherRow('MSFT') };
const NOT_KNOWN = otherPlan('plan-2', 'NOROW');

describe('how far the pattern holds is the picture\'s own steps', () => {
  it('in every stored world the picture draws steps for, and nothing where it draws none', async () => {
    const seen = { steps: [], none: [], noPicture: [] };
    for (const name of Object.keys(MADE_OF)) {
      const { now } = stepsHeldOf(await answerOfWorld(worldOf(name)));
      const picture = await pictureOfWorld(worldOf(name));
      if (picture.state === 'not_available') { seen.noPicture.push(name); continue; }
      if (picture.pattern === null) { expect(now, name).toBeNull(); seen.none.push(name); continue; }
      expect(now, name).toEqual(saidBy(picture));
      seen.steps.push(name);
    }
    expect(seen.steps).toEqual(expect.arrayContaining(['T1', 'T2', 'T2b', 'T3', 'T4', 'T5', 'T6', 'T6p', 'T6b', 'T9', 'D1', 'D2', 'D4', 'D4a', 'D8', 'T1split', 'D1split', 'fundSplit', 'fundGap', 'R1', 'R2', 'R9', 'B2', 'B3', 'R1split']));
    expect(seen.none).toEqual(expect.arrayContaining(['T7', 'T8', 'D5', 'D6', 'D7', 'splitInside', 'splitInLows', 'D1fundSplit', 'B1', 'R1volume']));
    expect(seen.noPicture.length).toBeGreaterThan(5);
  });
  it.each([
    ['a plan of theirs covers the sector', COVERED, 3, { number: 4, why: null, line: 'Your plans already cover Technology.' }],
    ['the sector of a plan of theirs is not known', NOT_KNOWN, 3, { number: 4, why: 'cover_not_known', line: 'Not known for Mon Dec 21. The sector of another plan you follow could not be read.' }],
  ])('a Diversifier, when %s', async (_what, docs, held, step) => {
    const w = worldOf('D1', { docs });
    const { now } = stepsHeldOf(await answerOfWorld(w));
    expect(now).toEqual(saidBy(await pictureOfWorld(w)));
    expect([now.held, now.of]).toEqual([held, 5]);
    expect(now.step).toMatchObject(step);
  });
  it.each(['tf1/low3_min', 'tf1/sma50', 'tf1/sma50_5ago', 'tf1/extension_guard'])('a stored row that lacks %s, which a step needs: nothing is said of the pattern, and nothing breaks', async (name) => {
    const w = worldOf('T1');
    const path = `setupScanRows/${S}_${w.made.symbol}_tf1`;
    const row = structuredClone(w.docs[path]);
    const held = [row.readings, row.checks].filter((part) => part && Object.hasOwn(part, name));
    expect(held).toHaveLength(1);
    delete held[0][name];
    const lacking = { ...w, db: makeScanDb({ ...w.docs, [path]: row }) };
    expect(stepsHeldOf(await answerOfWorld(lacking))).toEqual({ now: null, replay: true });
    expect((await pictureOfWorld(lacking)).state).toBe('not_available');
  });
  it('in words: a whole pattern has no step to say; a part says the first that does not hold; a breakout says why its last sets no levels', async () => {
    const nowOf = async (name) => stepsHeldOf(await answerOfWorld(worldOf(name))).now;
    expect(await nowOf('T1')).toEqual({ night: S, title: 'Trend Follower, Pullback and Resume', held: 6, of: 6, step: null });
    expect(await nowOf('T4')).toMatchObject({ held: 2, of: 6, step: { number: 3, heading: 'It dipped to its 20-day average', why: null, line: expect.stringMatching(/^Not yet\. Its lowest low of the last three sessions is \$/) } });
    expect(await nowOf('T3')).toMatchObject({ title: 'Trend Follower, Breakout', held: 5, of: 6, step: { number: 6, why: expect.stringMatching(/^[a-z_]+$/) } });
  });
  it('a Contrarian\'s, each of its codes: whole with a target and without one; three of four with no levels; one and two of four; and nothing where no pattern plays', async () => {
    const { title, steps } = PLAY_THE_PATTERN.patterns.failed_breakdown_reclaim;
    const nowOf = async (name) => stepsHeldOf(await answerOfWorld(worldOf(name))).now;
    const whole = { night: S, title, held: 4, of: 4, step: null };
    expect([await nowOf('R1'), await nowOf('R2')]).toEqual([whole, whole]);
    expect(await nowOf('R9')).toEqual({ ...whole, held: 3, step: { number: 4, heading: steps[3].heading, why: 'no_levels', line: 'Not set. The numbers of Mon Dec 21 give no stop and target.' } });
    expect(await nowOf('B2')).toMatchObject({ night: S, title, held: 1, of: 4, step: { number: 2, heading: steps[1].heading, why: null } });
    expect(await nowOf('B3')).toMatchObject({ night: S, title, held: 2, of: 4, step: { number: 3, heading: steps[2].heading, why: null } });
    expect([await nowOf('B1'), await nowOf('R1volume')]).toEqual([null, null]);
  });
  it('the night after a Contrarian\'s setup the scan still follows: no step, no stop and no target, and the setup\'s own day beside them', async () => {
    const w = laterWorld('R1', { later: [[50.3, 50.6]], docs: caseFoundOn(S, 'waiting', { family: 'ct1', symbol: 'CSCO' }) });
    const p = await pictureOfWorld(w);
    expect(w.night).toBe('2026-12-22');
    expect([p.state, p.night, p.pattern, p.title, p.steps, p.levels.stop.value, p.levels.target.value, p.case]).toEqual(['nothing_yet', w.night, null, null, [], null, null, { foundOn: S, filled: null, daysRun: 0 }]);
    // the floor is the setup's own low by now
    expect(p.levels.low20).toMatchObject({ value: 48.3, day: S });
    expect(p.line).toContain('$48.30');
    expect(stepsHeldOf(await answerOfWorld(w))).toEqual({ now: null, replay: false });
  });
});

describe('whether the replay has an answer', () => {
  it('a read that plays no steps tonight has one, and so has one that was not judged; none for an archetype with no pattern, or a night with no row', async () => {
    const codeOf = async (name, more) => replayCodeOf((await answerOfWorld(worldOf(name, more))).read);
    expect([await codeOf('T1'), await codeOf('T7'), await codeOf('D6'), await codeOf('splitInside')]).toEqual([null, null, null, null]);
    expect(await codeOf('T1', { archetype: 'degen' })).toBe('archetype_has_no_family');
    expect(await codeOf('T1', { docs: { 'agents/agent-1': { ownerId: 'player-2', archetype: 'momentum_chaser' } } })).toBe('no_archetype');
    expect(await codeOf('T1', { docs: { 'setupScanState/tf1': { family: 'tf1', floor: S, lastFinished: '2026-12-22', lastFinishedAt: 'x' } } })).toBe('not_computed_yet');
    const { docs } = worldOf('T1');
    const [path, row] = Object.entries(docs).find(([p]) => p.startsWith('setupScanRows/'));
    expect(await codeOf('T1', { docs: { [path]: { ...row, readings: {} } } })).toBe('row_not_understood');
  });
  it('none for a Contrarian, by a name of its own, whatever the night says: found, nothing yet, not judged, no row, or a row this build does not understand', async () => {
    const codeOf = async (name, more) => replayCodeOf((await answerOfWorld(worldOf(name, more))).read);
    expect(REFUSALS.noReplay).toBe('no_replay_for_this_family');
    const ct = Object.keys(MADE_OF).filter((name) => MADE_OF[name].family === 'ct1');
    expect(ct).toEqual(['R1', 'R2', 'R9', 'B1', 'B2', 'B3', 'R1volume', 'R1split']);
    for (const name of ct) expect([name, await codeOf(name)]).toEqual([name, REFUSALS.noReplay]);
    // no night finished, no row for the stock, and a row with nothing on it
    const [path, row] = Object.entries(worldOf('R1').docs).find(([p]) => p.startsWith('setupScanRows/'));
    const state = { family: 'ct1', floor: S, lastFinished: null, lastFinishedAt: null };
    for (const docs of [{ 'setupScanState/ct1': state }, { 'setupScanState/ct1': { ...state, lastFinished: '2026-12-22' } }, { [path]: { ...row, readings: {} } }]) expect(await codeOf('R1', { docs })).toBe(REFUSALS.noReplay);
    // and every other family's has none of that name
    for (const name of Object.keys(MADE_OF).filter((n) => !ct.includes(n))) expect([name, await codeOf(name)]).toEqual([name, null]);
  });
  it('the flag says it: true exactly when there is no such code', async () => {
    for (const [name, more] of [['T1', {}], ['D6', {}], ['T1', { archetype: 'degen' }], ['R1', {}], ['B1', {}]]) {
      const answer = await answerOfWorld(worldOf(name, more));
      expect(stepsHeldOf(answer).replay).toBe(replayCodeOf(answer.read) === null);
    }
    expect(stepsHeldOf(await answerOfWorld(worldOf('T1', { archetype: 'degen' })))).toEqual({ now: null, replay: false });
  });
});
