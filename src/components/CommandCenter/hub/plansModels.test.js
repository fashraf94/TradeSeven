// src/components/CommandCenter/hub/plansModels.test.js
//
// The Plans tab, session 2: the two pure models behind the run and the board (hub/planRunModel.js, hub/planBoardModel.js), where a rule is
// finer than a drawing shows. What the screens draw from them is held in the hub: CommandCenterHub.plansRun and .plansBoard.jsdom.test.jsx.

import { describe, expect, it } from 'vitest';
import { PLANS_ANSWERS as A } from '../__fixtures__/plansFixtures';
import { chartLineOf, lanesOf, measuresOf, ringLitOf, rowIdOf } from './planBoardModel';
import { RUN_PARTS, filledIn, litQueueOf, rowsHeldBack, runBoxesOf, runIsOn, runReadyOf } from './planRunModel';

const [NORTHLINE, COPPERVALE, HALDEN] = A.boardChoose.rows;

describe('the run', () => {
  const run = A.runUneven.run;

  it('the parts light plan by plan as sent, and in each in the contract\'s order, whatever order the answer lists them in', () => {
    expect(RUN_PARTS).toEqual(['question', 'fact', 'wrongIf', 'peers', 'nextCheck']);
    const turned = { ...run, forms: run.forms.map((form) => ({ ...form, parts: [...form.parts].reverse() })) };
    expect(filledIn(turned)).toEqual(['run-form-1:question', 'run-form-1:fact', 'run-form-1:wrongIf', 'run-form-1:peers', 'run-form-2:question', 'run-form-3:question', 'run-form-3:fact']);
    expect(filledIn(null)).toEqual([]);
  });

  it('only the first of the queue is drawn lit, and it is the one lighting; a part the server took back is not in it', () => {
    const queue = litQueueOf(run, ['run-form-1:question', 'run-form-1:fact', 'run-form-9:question']);
    expect(queue[0]).toBe('run-form-1:wrongIf');
    const [first, second] = runBoxesOf(run, { queue });
    expect(first.parts.map((p) => [p.mark, p.lighting])).toEqual([['done', false], ['done', false], ['done', true], ['open', false], ['open', false]]);
    expect(second.parts.map((p) => p.mark)).toEqual(['open', 'open', 'open', 'open', 'open']);
  });

  it('a plan that ended with ticks still to light is not drawn as ended until they are lit', () => {
    const ended = { ...A.runOneFails.run };
    const [one, two] = runBoxesOf(ended, { queue: ['run-form-1:nextCheck', 'run-form-2:question', 'run-form-2:fact'] });
    expect([one.over, one.finished, two.over, two.failed, two.line, two.parts.map((p) => p.mark)]).toEqual([false, false, false, false, null, ['open', 'open', 'open', 'open', 'open']]);
    // Neither has left its box, so neither row is drawn, whatever the tab's rows hold.
    const rows = [{ kind: 'choose', sessionId: 'run-form-1' }];
    expect([rowsHeldBack(ended, { rows, queue: ['run-form-1:nextCheck'] }), rowsHeldBack(ended, { rows }), rowsHeldBack(null)]).toEqual([['run-form-1', 'run-form-2'], ['run-form-2'], []]);
  });

  it('a finished plan leaves the run when the tab holds its row, followed or not, or was read since the run ended', () => {
    const done = A.runDone.run;
    const ids = (more) => runBoxesOf(done, more).map((b) => b.id);
    expect(ids({})).toEqual(['run-form-1', 'run-form-2', 'run-form-3']);
    expect(ids({ rows: [{ kind: 'choose', sessionId: 'run-form-1' }, { kind: 'followed', planId: 'run-form-2' }] })).toEqual(['run-form-3']);
    expect(ids({ endOf: done.runId })).toEqual([]);
    expect(ids({ endOf: 'another-run' })).toHaveLength(3);
    // A run still in flight: the tab's last read may be older than the plan.
    expect(runBoxesOf({ ...done, state: 'filling' }, { endOf: done.runId })).toHaveLength(3);
  });

  it('a plan of a run still in flight leaves it as its row comes; a row that comes before the run says it finished is held back; a row that left does not bring its box back', () => {
    const run = { ...A.runDone.run, state: 'filling', forms: A.runDone.run.forms.map((form, i) => (i === 1 ? { ...form, state: 'running' } : form)) };
    const places = (at) => [runBoxesOf(run, at).map((b) => b.id), rowsHeldBack(run, at)];
    const rows = A.runDone.rows.slice(0, 2);
    expect(places({ rows })).toEqual([['run-form-2', 'run-form-3'], ['run-form-2', 'run-form-3']]);
    expect(places({ rows: [], landed: ['run-form-1', 'run-form-2'] })).toEqual([['run-form-2', 'run-form-3'], ['run-form-2', 'run-form-3']]);
  });

  it('the count line only over a run that is over, with no line of the server\'s, while all it finished are still to choose', () => {
    const { run: done, rows } = A.runDone;
    expect(runReadyOf(done, rows)).toBe(3);
    expect([runReadyOf({ ...done, state: 'filling' }, rows), runReadyOf({ ...done, message: 'x' }, rows), runReadyOf(done, rows.slice(1)), runReadyOf({ ...done, forms: [], finished: 0 }, rows)]).toEqual([null, null, null, null]);
    expect([runIsOn(null), runIsOn(done), runIsOn({ state: 'stopped' }), runIsOn({ state: 'reading' })]).toEqual([false, false, false, true]);
  });
});

describe('the board', () => {
  it('inside a lane the server\'s order is kept, and a risk word this build does not know has a lane of its own before the last', () => {
    const rows = [{ ...HALDEN, risk: null }, { ...NORTHLINE, risk: { word: 'Wild', usualMove: 'x' } }, { ...COPPERVALE, risk: { word: 'CALM', usualMove: 'x' } }, { ...HALDEN, sessionId: 'b', risk: { word: 'calm', usualMove: 'x' } }];
    expect(lanesOf(rows, 'risk').map((lane) => [lane.title, lane.rows.map(rowIdOf)])).toEqual([['CALM', ['form-coppervale', 'b']], ['Wild', ['form-northline']], ['Not known yet', ['form-halden']]]);
  });

  it('a row its archetype leads has its own lane whatever its research; the lane is only in Confidence', () => {
    const rows = [{ ...NORTHLINE, lead: 'archetype' }, COPPERVALE];
    expect(lanesOf(rows, 'confidence').map((lane) => lane.title)).toEqual(['Supported', 'Your archetype']);
    expect(lanesOf(rows, 'span').map((lane) => lane.title)).toEqual(['Short', 'Medium']);
  });

  it('what confidence is not is said in every arrangement', () => {
    for (const sort of ['confidence', 'span', 'risk']) expect(measuresOf(sort).at(-1)).toMatch(/not the odds of a profit/);
  });

  it('the ring lights one, two or three parts, none without evidence', () => {
    expect([null, { level: 'thin' }, { level: 'supported' }, { level: 'well' }].map(ringLitOf)).toEqual([0, 1, 2, 3]);
  });

  it('the small chart: left to right, up is up, inside its box; a flat path is its middle; no path, no line', () => {
    expect(chartLineOf([1, 3, 2], 100, 40, 5)).toBe('M0.0 35.0L50.0 5.0L100.0 20.0');
    expect(chartLineOf([2, 2], 100, 40)).toBe('M0.0 20.0L100.0 20.0');
    expect([chartLineOf(null, 1, 1), chartLineOf([1], 1, 1)]).toEqual([null, null]);
  });
});
