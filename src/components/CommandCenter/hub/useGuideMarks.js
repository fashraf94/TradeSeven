// src/components/CommandCenter/hub/useGuideMarks.js
//
// The onboarding guide — ITS TWO MARKS IN THE BROWSER, and the only thing the guide keeps anywhere (the go of Dec 24, 2026; the server has
// no field for it):
//   over       the guide was skipped, or a first plan was followed. It never comes back in this browser;
//   pointers   the four pointers on the first plan were closed. They never come back either.
//   store      localStorage under `cc.guide.{uid}`, one small object, so the marks outlive the tab. Each account has its own; another
//              account's stay where they are, and are never read for this one. A mark is only ever added: one that another tab of this
//              browser kept meanwhile is not taken back by this one's.
//   storage    every call is guarded. With it unavailable (private mode, a blocked or full store) a mark holds for the visit, from memory.
// No word a player typed is ever kept here. No effect, timer or listener: the state is read again during render when the account changes.

import { useRef, useState } from 'react';

export const guideStorageKey = (uid) => `cc.guide.${uid}`;
const NO_MARKS = /* @__PURE__ */ Object.freeze({ over: false, pointers: false });

function load(uid) {
  if (!uid) return NO_MARKS;
  try {
    const kept = JSON.parse(localStorage.getItem(guideStorageKey(uid)) ?? 'null');
    return { over: kept?.over === true, pointers: kept?.pointers === true };
  } catch {
    return NO_MARKS;
  }
}

function save(uid, marks) {
  try {
    localStorage.setItem(guideStorageKey(uid), JSON.stringify(marks));
  } catch {
    // Unavailable or full: the mark holds for the visit.
  }
}

/**
 * @param {string|null} uid  the player; null while nobody is known, who has no marks and keeps none
 * @returns {{ marks: { over: boolean, pointers: boolean }, mark: (name: 'over'|'pointers') => void }}
 */
export default function useGuideMarks(uid) {
  const [state, setState] = useState(() => ({ uid, marks: load(uid) }));
  let current = state;
  if (state.uid !== uid) {
    current = { uid, marks: load(uid) };
    setState(current);
  }
  // Two marks in one tick both stay: the second starts from the first, not from the render before it.
  const latest = useRef(current);
  latest.current = current;

  const mark = (name) => {
    // Not so for an answer that comes after the account changed: its mark is kept for the account it is about, and the one here stays as it is.
    const mine = latest.current.uid === uid;
    const [here, kept] = [mine ? latest.current.marks : NO_MARKS, load(uid)];
    const marks = { over: here.over || kept.over || name === 'over', pointers: here.pointers || kept.pointers || name === 'pointers' };
    if (mine) {
      latest.current = { uid, marks };
      setState(latest.current);
    }
    if (uid) save(uid, marks);
  };

  return { marks: current.marks, mark };
}
