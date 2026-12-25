// src/components/CommandCenter/GuideScope.jsx
//
// The onboarding guide — WHAT THIS VISIT KNOWS, around the hub's shells (HubPlansScope.jsx, only with the guide's switch on). It lives as long
// as the hub does, so opening another of the hub's tabs, or turning the phone, loses nothing; a reload starts afresh, but for the two marks
// (hub/useGuideMarks.js). A player's words are held here only while they are on the way to a direction, and never kept in the browser.
// It asks nobody for anything: the tab's one read is HubPlansScope's.
// No effect, timer or listener: another account's visit is dropped, a direction the server has is put away, and a run seen going is noted, while it
// renders.

import React, { use, useCallback, useMemo, useRef, useState } from 'react';
import { useAuthIdentity } from '../../services/authIdentity';
import { GuideContext } from './hub/guideContext';
import { takenOf } from './hub/guideModel';
import { HubPlansContext } from './hub/hubBookRead';
import { runIsOn } from './hub/planRunModel';
import useGuideMarks from './hub/useGuideMarks';

/**
 *   pick       the card chosen on Meet, not saved yet
 *   saving     the change is on its way
 *   failed     it did not go through: Meet says so, also to a player who comes back from another tab
 *   saved      { to, after }: the change of archetype this visit saved, and the record of the agent it was made on (hub/guideModel.js)
 *   refused    the lock the server named when it refused a change, and the hub's own read it was ahead of (the same)
 *   thoughts   what the player typed about each place, by its code: { text, words }, the thought and the direction for it, in the order the directions
 *              were typed or sent in. It stays with its place until the server has that direction (hub/guideModel.js typedInto, takenOf, draftOf)
 *   open       the screen that stands over the places: { place, step: 'say' | 'shape' }, or null
 *   sent       what the last start was made with, { place, thought }, until it is settled: what the server says of it is said over that thought
 *   cleared    how often the tab took a direction out of its box because the server had it, as this visit saw it last (src/hooks/useHubPlans.js)
 *   saw        the run this visit saw going
 *   told       the run whose "You brought a thought" sheet was closed
 *   seen       the pointers that are behind them, by name: those they went on from, and the one that asks for the player once one was opened
 *   playing    a plan's pattern is open in its player: no pointer stands on the page meanwhile
 *   after      this visit's first Follow, until the guide is finished: { end, done }. `end` once the player asked where the plan is; `done` the run
 *              that had nothing left to show them then, or null: any other one is at the end with them
 */
const FRESH = /* @__PURE__ */ Object.freeze({
  pick: null, saving: false, failed: false, saved: null, refused: null, thoughts: {}, open: null, sent: null, cleared: 0, saw: null, told: null, seen: [], playing: false, after: null,
});

export default function GuideScope({ children }) {
  const plans = use(HubPlansContext);
  const identity = useAuthIdentity();
  const uid = identity?.resolved === true && typeof identity.uid === 'string' ? identity.uid : null;
  const { marks, mark } = useGuideMarks(uid);
  const [state, setState] = useState({ uid, visit: FRESH });
  let current = state;
  if (current.uid !== uid) current = { uid, visit: FRESH };
  let { visit } = current;
  const cleared = plans?.cleared ?? 0;
  if (visit.cleared !== cleared) visit = { ...visit, cleared, ...takenOf(visit) };
  // A run is going, from this visit's direction or another browser's: when it ends with nothing the player is at the places, and why a start before it
  // did not go through is not said any more. One still on its way is answered yet. What they typed and did not send is still theirs.
  const run = plans?.read?.view?.run ?? null;
  if (runIsOn(run) && visit.saw !== run.runId) visit = { ...visit, saw: run.runId, open: null, sent: plans.starting.busy ? visit.sent : null };
  if (visit !== current.visit) current = { uid, visit };
  if (current !== state) setState(current);
  // An answer that comes after the account changed changes nothing of the new one's.
  const change = useCallback((part) => setState((prev) => (prev.uid === uid ? { uid, visit: { ...prev.visit, ...(typeof part === 'function' ? part(prev.visit) : part) } } : prev)), [uid]);
  // The hub's reads of the agent and of the League lock as Meet drew them last: an answer that comes later than its press stands beside these.
  const reads = useRef(null);
  const guide = useMemo(() => ({ marks, mark, visit, change, reads }), [marks, mark, visit, change]);
  return <GuideContext.Provider value={guide}>{children}</GuideContext.Provider>;
}
