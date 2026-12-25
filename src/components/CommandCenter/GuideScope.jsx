// src/components/CommandCenter/GuideScope.jsx
//
// The onboarding guide — WHAT THIS VISIT KNOWS, around the hub's shells (HubPlansScope.jsx, only with the guide's switch on). It lives as long
// as the hub does, so opening another of the hub's tabs, or turning the phone, loses nothing; a reload starts afresh, but for the two marks
// (hub/useGuideMarks.js). A player's words are held here only while they are on the way to a direction, and never kept in the browser.
// It asks nobody for anything: the tab's one read is HubPlansScope's.
// No effect, timer or listener: another account's visit is dropped, and a run seen going is noted, while it renders.

import React, { use, useCallback, useMemo, useRef, useState } from 'react';
import { useAuthIdentity } from '../../services/authIdentity';
import { GuideContext } from './hub/guideContext';
import { HubPlansContext } from './hub/hubBookRead';
import { runIsOn } from './hub/planRunModel';
import useGuideMarks from './hub/useGuideMarks';

/**
 *   pick       the card chosen on Meet, not saved yet
 *   saving     the change is on its way
 *   failed     it did not go through: Meet says so, also to a player who comes back from another tab
 *   saved      { to, after }: the change of archetype this visit saved, and the record of the agent it was made on (hub/guideModel.js)
 *   refused    the lock the server named when it refused a change, and the hub's own read it was ahead of (the same)
 *   thoughts   what the player typed about each place, by its code: { text, words }, the thought and the direction for it. It stays with its place
 *   open       the screen that stands over the places: { place, step: 'say' | 'shape' }, or null
 *   sent       what the last start was made with, { place, thought }: what the server says of a start is said over that thought
 *   saw        the run this visit saw going
 *   told       the run whose "You brought a thought" sheet was closed
 *   point      the pointer the player moved to, and the plan whose page it stands on: { of, at }; null until one was passed
 *   seen       the pointers that are behind them, by name: those they went on from, and the one that asks for the player once one was opened
 *   playing    a plan's pattern is open in its player: no pointer stands on the page meanwhile
 *   after      this visit's first Follow, until the guide is finished: { end, runs }. `end` once the player asked where the plan is; `runs` when the
 *              run still had something to show them then
 */
const FRESH = /* @__PURE__ */ Object.freeze({
  pick: null, saving: false, failed: false, saved: null, refused: null, thoughts: {}, open: null, sent: null, saw: null, told: null, point: null, seen: [], playing: false, after: null,
});

export default function GuideScope({ children }) {
  const plans = use(HubPlansContext);
  const identity = useAuthIdentity();
  const uid = identity?.resolved === true && typeof identity.uid === 'string' ? identity.uid : null;
  const { marks, mark } = useGuideMarks(uid);
  const [state, setState] = useState({ uid, visit: FRESH });
  let current = state;
  if (current.uid !== uid) current = { uid, visit: FRESH };
  const run = plans?.read?.view?.run ?? null;
  // A direction was given: the thought it came from is behind the player, and a run that ends with nothing leads back to the places.
  if (runIsOn(run) && current.visit.saw !== run.runId) current = { uid, visit: { ...current.visit, saw: run.runId, thoughts: {}, open: null, sent: null } };
  if (current !== state) setState(current);
  const { visit } = current;
  // An answer that comes after the account changed changes nothing of the new one's.
  const change = useCallback((part) => setState((prev) => (prev.uid === uid ? { uid, visit: { ...prev.visit, ...(typeof part === 'function' ? part(prev.visit) : part) } } : prev)), [uid]);
  // The hub's reads of the agent and of the League lock as Meet drew them last: an answer that comes later than its press stands beside these.
  const reads = useRef(null);
  const guide = useMemo(() => ({ marks, mark, visit, change, reads }), [marks, mark, visit, change]);
  return <GuideContext.Provider value={guide}>{children}</GuideContext.Provider>;
}
