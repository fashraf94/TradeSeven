// src/components/CommandCenter/GuideScope.jsx
//
// The onboarding guide — WHAT THIS VISIT KNOWS, around the hub's shells (HubPlansScope.jsx, only with the guide's switch on). It lives as long
// as the hub does, so opening another of the hub's tabs, or turning the phone, loses nothing; a reload starts afresh, but for the two marks
// (hub/useGuideMarks.js). A player's words are held here only while they are on the way to a direction, and never kept in the browser.
// It asks nobody for anything: the tab's one read is HubPlansScope's.
// No effect, timer or listener: another account's visit is dropped, and a run seen going is noted, while it renders.

import React, { use, useCallback, useMemo, useState } from 'react';
import { useAuthIdentity } from '../../services/authIdentity';
import { GuideContext } from './hub/guideContext';
import { HubPlansContext } from './hub/hubBookRead';
import { runIsOn } from './hub/planRunModel';
import useGuideMarks from './hub/useGuideMarks';

/**
 *   pick       the card chosen on Meet, not saved yet
 *   saved      { from, to }: the change of archetype this visit saved
 *   refused    the lock the server named when it refused a change
 *   own        the words in the box beside the places
 *   thought    the screen over them: { place, text, step: 'say' | 'shape' }, or null
 *   saw        the run this visit saw going
 *   told       the run whose "You brought a thought" sheet was closed
 *   point      the pointer on a plan's page the player is at, by its name; null until one was passed
 *   playing    a plan's pattern is open in its player: no pointer stands on the page meanwhile
 *   watched    one was opened in this visit, so the pointer that asks for it has nothing left to say
 *   after      this visit's first Follow, until the guide is finished: { end }, true once the player asked where the plan is
 */
const FRESH = /* @__PURE__ */ Object.freeze({ pick: null, saved: null, refused: null, own: '', thought: null, saw: null, told: null, point: null, playing: false, watched: false, after: null });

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
  if (runIsOn(run) && current.visit.saw !== run.runId) current = { uid, visit: { ...current.visit, saw: run.runId, thought: null, own: '' } };
  if (current !== state) setState(current);
  const { visit } = current;
  // An answer that comes after the account changed changes nothing of the new one's.
  const change = useCallback((part) => setState((prev) => (prev.uid === uid ? { uid, visit: { ...prev.visit, ...part } } : prev)), [uid]);
  const guide = useMemo(() => ({ marks, mark, visit, change }), [marks, mark, visit, change]);
  return <GuideContext.Provider value={guide}>{children}</GuideContext.Provider>;
}
