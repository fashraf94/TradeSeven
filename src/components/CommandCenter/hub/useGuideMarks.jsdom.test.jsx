// @vitest-environment jsdom
//
// src/components/CommandCenter/hub/useGuideMarks.jsdom.test.jsx
//
// The onboarding guide's two marks in the browser, by themselves (the hub's own rows are CommandCenterHub.guideStart|guidePlans.jsdom.test.jsx):
// a mark is only ever added, each account has its own, and an answer that comes after the account changed touches only the account it is about.

import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import useGuideMarks, { guideStorageKey } from './useGuideMarks';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let here;
let root;
function Probe({ uid }) { here = useGuideMarks(uid); return null; }
const show = (uid) => act(() => { root.render(<Probe uid={uid} />); });
const kept = (uid) => JSON.parse(localStorage.getItem(guideStorageKey(uid)));
const keep = (uid, marks) => localStorage.setItem(guideStorageKey(uid), JSON.stringify(marks));

beforeEach(() => {
  localStorage.clear();
  root = createRoot(document.createElement('div'));
});
afterEach(() => {
  act(() => root.unmount());
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('the guide\'s two marks', () => {
  it('are read for the account, and anything else in their place counts as none', () => {
    keep('a', { over: true, pointers: false });
    show('a');
    expect(here.marks).toEqual({ over: true, pointers: false });
    for (const other of ['', 'null', '7', '"over"', '{"over":"yes","pointers":1}']) {
      localStorage.setItem(guideStorageKey('b'), other);
      show('b');
      expect(here.marks, other).toEqual({ over: false, pointers: false });
      show('a');
    }
  });

  it('are only ever added: two in one tick both stay, and so does one that another tab of this browser kept meanwhile', () => {
    show('a');
    act(() => { here.mark('pointers'); here.mark('over'); });
    expect([here.marks, kept('a')]).toEqual([{ over: true, pointers: true }, { over: true, pointers: true }]);
    show('b');
    keep('b', { over: true, pointers: false });
    act(() => here.mark('pointers'));
    expect([here.marks, kept('b')]).toEqual([{ over: true, pointers: true }, { over: true, pointers: true }]);
  });

  it('are the account\'s own, also when an answer comes after the account changed', () => {
    show('a');
    const late = here.mark;
    keep('b', { over: false, pointers: true });
    show('b');
    act(() => late('over'));
    // It is kept for the account it is about, with nothing of the other's; and the one that is here now stays as it was.
    expect(kept('a')).toEqual({ over: true, pointers: false });
    expect([here.marks, kept('b')]).toEqual([{ over: false, pointers: true }, { over: false, pointers: true }]);
    show('a');
    expect(here.marks).toEqual({ over: true, pointers: false });
  });

  it('hold for the visit when the browser keeps nothing, and a late answer about another account does not take them away', () => {
    const blocked = () => { throw new DOMException('blocked', 'SecurityError'); };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    show('a');
    const late = here.mark;
    show('b');
    act(() => here.mark('over'));
    act(() => late('pointers'));
    expect(here.marks).toEqual({ over: true, pointers: false });
  });

  it('are none, and none is kept, while nobody is known', () => {
    show(null);
    act(() => here.mark('over'));
    expect(localStorage.length).toBe(0);
    show('a');
    expect(here.marks).toEqual({ over: false, pointers: false });
  });
});
