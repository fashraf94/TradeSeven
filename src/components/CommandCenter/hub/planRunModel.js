// src/components/CommandCenter/hub/planRunModel.js
//
// The Plans tab, session 2 — WHAT A RUN DRAWS, pure (the go of 23 Dec 2026, section 4). `run` is the server's own run, read field by field
// (src/services/directionPlansService.js). Its rules:
//   - A TICK IS NEVER AHEAD OF THE SERVER. A part is drawn done only when the server says it is filled now. When several land in one
//     answer they light one after another, in the contract's order: the plans as sent, and in each its five parts as listed below. The
//     queue is `litQueueOf`; hub/useRunTicks.js walks it.
//   - A PART IS DRAWN FAILED only once its plan has ended, and its last tick is lit. Until then a part not filled is only "not yet": the
//     server's word for the two is the same.
//   - A FINISHED PLAN GOES TO THE BOARD AT ONCE, whatever the others do: as soon as its last tick is lit and a read of the tab holds its
//     row. Every plan of the run is in one place, never in both: the board holds back the row of each box still drawn (`landedIn`,
//     `rowsHeldBack`), also when that read is ahead of the run's own state.
//   - Once a run is over its result is the server's `message`; with none, how many plans are ready, while they are still there to choose.
// Reads only its arguments. No clock, no I/O.

/** The contract's five parts, in its order. "The next check" is filled last, by code. */
export const RUN_PARTS = /* @__PURE__ */ Object.freeze(['question', 'fact', 'wrongIf', 'peers', 'nextCheck']);

export const RUN_MARKS = /* @__PURE__ */ Object.freeze({ DONE: 'done', OPEN: 'open', FAILED: 'failed' });

export const runIsOver = (run) => run?.state === 'done' || run?.state === 'stopped';
export const runIsOn = (run) => Boolean(run) && !runIsOver(run);

const tickOf = (form, part) => `${form.sessionId}:${part}`;
const isFilled = (form, part) => form.parts.some((p) => p.key === part && p.state === 'filled');

/** Every part the server says is filled, in the contract's order. */
export function filledIn(run) {
  return (run?.forms ?? []).flatMap((form) => RUN_PARTS.filter((part) => isFilled(form, part)).map((part) => tickOf(form, part)));
}

/** The parts filled and not lit yet, in the order they light. The first is the one lighting now. */
export function litQueueOf(run, lit) {
  return filledIn(run).filter((tick) => !lit.includes(tick));
}

const waits = (form, queue) => RUN_PARTS.some((part) => queue.includes(tickOf(form, part)));

/** Is this plan on the board already? Its row is in the tab's rows, or was (`landed`), or the tab was read since the run ended. */
function landedIn(form, run, { rows = [], queue = [], endOf = null, landed = [] }) {
  if (form.state !== 'finished' || waits(form, queue)) return false;
  return landed.includes(form.sessionId) || rows.some((r) => (r.sessionId ?? r.planId) === form.sessionId) || (runIsOver(run) && endOf === run.runId);
}
const stillIn = (run, at) => (run?.forms ?? []).filter((form) => !landedIn(form, run, at));

/** The run's boxes: every plan of it that is not on the board, each part with its mark. `lighting`: the part whose tick lights now. */
export function runBoxesOf(run, at = {}) {
  const { queue = [] } = at;
  return stillIn(run, at).map((form) => {
    const waiting = waits(form, queue);
    const over = form.state !== 'running' && !waiting;
    return {
      id: form.sessionId,
      symbol: form.symbol,
      name: form.name,
      over,
      failed: over && form.state === 'not_finished',
      finished: over && form.state === 'finished',
      line: over && form.state === 'not_finished' ? form.line : null,
      parts: RUN_PARTS.map((key) => {
        const tick = tickOf(form, key);
        const done = isFilled(form, key) && (!queue.includes(tick) || tick === queue[0]);
        return { key, tick, mark: done ? RUN_MARKS.DONE : over ? RUN_MARKS.FAILED : RUN_MARKS.OPEN, lighting: tick === queue[0] };
      }),
    };
  });
}

/** The rows the board holds back: those of the plans still in their box, by the same rule. */
export function rowsHeldBack(run, at = {}) {
  return stillIn(run, at).map((form) => form.sessionId);
}

/** How many plans of a run that is over are still on the list to choose from, when that is all it finished; else null (a line with a count would
 *  be untrue). Null too for a run whose direction was not sent: the line names it. */
export function runReadyOf(run, rows) {
  if (!runIsOver(run) || run.message !== null || run.direction === null || !(run.finished > 0)) return null;
  const ids = run.forms.filter((f) => f.state === 'finished').map((f) => f.sessionId);
  const here = rows.filter((r) => r.kind === 'choose' && ids.includes(r.sessionId)).length;
  return here === run.finished ? here : null;
}
