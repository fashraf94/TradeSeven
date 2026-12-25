// api/_utils/planPicture/held.test.js
//
// Monitoring in tabs, the server half, Part E: how far the pattern holds, from the stored row alone, held equal to the
// picture's own steps for the same plan and night over every stored world; and the one rule for whether the replay answers.

import { describe, it, expect, vi } from 'vitest';

vi.mock('./mode.js', () => ({ PLAN_PICTURE_MODE: 'on', planPictureIsOn: () => true }));
// It draws every world: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 20_000 });

import { MADE_OF, PLAYER, S, answerOfWorld, makeScanDb, otherPlan, otherRow, worldOf } from './__fixtures__/worlds.js';
import { replayCodeOf, stepsHeldOf } from './held.js';
import { readPlanPicture } from './reader.js';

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
    expect(seen.steps).toEqual(expect.arrayContaining(['T1', 'T2', 'T2b', 'T3', 'T4', 'T5', 'T6', 'T6p', 'T6b', 'T9', 'D1', 'D2', 'D4', 'D4a', 'D8', 'T1split', 'D1split', 'fundSplit', 'fundGap']));
    expect(seen.none).toEqual(expect.arrayContaining(['T7', 'T8', 'D5', 'D6', 'D7', 'splitInside', 'splitInLows', 'D1fundSplit']));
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
});

describe('whether the replay has an answer', () => {
  it('a read that plays no steps tonight has one, and so has one that was not judged; none for an archetype with no pattern, or a night with no row', async () => {
    const codeOf = async (name, more) => replayCodeOf((await answerOfWorld(worldOf(name, more))).read);
    expect([await codeOf('T1'), await codeOf('T7'), await codeOf('D6'), await codeOf('splitInside')]).toEqual([null, null, null, null]);
    expect(await codeOf('T1', { archetype: 'contrarian' })).toBe('archetype_has_no_family');
    expect(await codeOf('T1', { docs: { 'agents/agent-1': { ownerId: 'player-2', archetype: 'momentum_chaser' } } })).toBe('no_archetype');
    expect(await codeOf('T1', { docs: { 'setupScanState/tf1': { family: 'tf1', floor: S, lastFinished: '2026-12-22', lastFinishedAt: 'x' } } })).toBe('not_computed_yet');
    const { docs } = worldOf('T1');
    const [path, row] = Object.entries(docs).find(([p]) => p.startsWith('setupScanRows/'));
    expect(await codeOf('T1', { docs: { [path]: { ...row, readings: {} } } })).toBe('row_not_understood');
  });
  it('the flag says it: true exactly when there is no such code', async () => {
    for (const [name, more] of [['T1', {}], ['D6', {}], ['T1', { archetype: 'contrarian' }]]) {
      const answer = await answerOfWorld(worldOf(name, more));
      expect(stepsHeldOf(answer).replay).toBe(replayCodeOf(answer.read) === null);
    }
    expect(stepsHeldOf(await answerOfWorld(worldOf('T1', { archetype: 'contrarian' })))).toEqual({ now: null, replay: false });
  });
});
