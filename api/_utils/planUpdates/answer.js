// api/_utils/planUpdates/answer.js
//
// Beta task 3.3, the update panel — WHAT THE ROUTE CALLS. Two functions, so the research route holds no rule of the
// panel's: the read, and the one action with its four operations. Each answers with the panel as it is AFTER the
// operation (reader.js reads it again), so the screen never guesses what changed.
//
// The player's id is the route's, from the verified token. The body's fields are read here by name and nothing in the
// body is read as a player's id:
//   op         'keep' | 'again' | 'mark' | 'stop' (model.js PANEL_OPS)
//   planId     the plan
//   updateId   the update the player was reading. Needed by keep and mark; optional for again and stop (the plan's
//              panel can be open with no update yet, and both still work: the answer's entry is then not written)
//   mark       'useful' | 'not_useful' (mark)
//   rev        the plan's revision the player was shown (stop)
//   requestId  the id of the press, made by the screen once for a press (again): the same press twice is one request
//
// `done` says what the operation came to, as codes and days: { op, saved, replay, request, allowedFrom, allowedFromWords }.
//   saved      what was asked now holds: the entry is in the record (keep, mark), the request was made (again: it
//              stands, or, for a press sent again later, the night's run has since answered it), the plan has ended (stop)
//   replay     it already held before this request
//   request    again only: model.js REQUEST_STATES. A refusal that is a state of the plan's requests (one is open, it
//              is too soon, requests are closed, the plan has ended) is answered here, never as an error, and never as sent
//   allowedFrom, allowedFromWords   too_soon only: the first market day another check may be asked for

import { PANEL_OPS } from './model.js';
import { readPanel } from './reader.js';
import { ROW, etDateOf, pagePlanOf, refuse } from './source.js';
import { askAgain, keepUpdate, markUpdate, stopFromPanel } from './store.js';

// the Plans tab's rows take their "last check" state from the same rule as the panel (reader.js rowCheckOf), and the pattern's
// replay takes the night a plan came in from the price line's own rule (startDayOf); both pass through here so the route
// loads one file of this folder. So does the rule for what a plan keeps from the moment it is followed (atFollowOf: the
// plan thread's page of 31 Dec 2026, part 2), which the route hands to the follow's own save
export { atFollowOf, readRowPattern, rowCheckOf, startDayOf } from './reader.js';

const doneOf = (op, over) => ({ op, saved: false, replay: false, request: null, allowedFrom: null, allowedFromWords: null, ...over });

/** One plan's panel for the signed-in player: `{ panel }`. */
export async function panelAnswerOf(db, { uid, planId, nowMs }) {
  return { panel: await readPanel(db, { uid, planId, nowMs }) };
}

/**
 * One operation of the panel, then the panel as it is now: `{ panel, done }`.
 * @param {object} db
 * @param {{ uid: string, body: object, nowMs: number }} a  `uid`: the signed-in player's id; `body`: the request's body
 */
export async function panelActionOf(db, { uid, body, nowMs }) {
  const op = body?.op;
  if (!PANEL_OPS.includes(op)) throw refuse(400, 'invalid_request');
  const nowIso = new Date(nowMs).toISOString();
  const planId = body.planId;
  const updateId = body.updateId === undefined || body.updateId === null ? null : body.updateId;
  let done;
  if (op === 'keep' || op === 'mark') {
    // with no update named, the store refuses the request before any read (an id that is none)
    const r = op === 'keep' ? await keepUpdate(db, { uid, planId, updateId, nowIso }) : await markUpdate(db, { uid, planId, updateId, mark: body.mark, nowIso });
    done = doneOf(op, { saved: r.saved, replay: r.replay });
  } else if (op === 'again') {
    const r = await askAgain(db, { uid, planId, requestId: body.requestId, updateId, nowIso });
    done = doneOf(op, { saved: r.state === 'sent', replay: r.replay, request: r.state, allowedFrom: r.allowedFrom, allowedFromWords: ROW.weekdayOf(r.allowedFrom, etDateOf(nowIso)) });
  } else {
    // A Stop refused for a revision that moved (`plan_stale`) comes with the plan as it is now, answered whole. It is
    // sent as the plan's own page is sent it: a check day that has passed is left out, of the plan and of its copy of
    // the research (directionPlans/pageCheckDay.js), on a copy. The stored plan keeps its day.
    const r = await stopFromPanel(db, { uid, planId, rev: body.rev, updateId, nowIso })
      .catch((err) => { throw err?.code === 'plan_stale' ? refuse(409, 'plan_stale', { ...err.extra, plan: pagePlanOf(err.extra?.plan, etDateOf(nowIso)) }) : err; });
    done = doneOf(op, { saved: true, replay: r.replay });
  }
  return { panel: await readPanel(db, { uid, planId, nowMs }), done };
}
