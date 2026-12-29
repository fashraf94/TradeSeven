// @vitest-environment jsdom
//
// src/components/CommandCenter/hub/usePlanPlay.jsdom.test.jsx
//
// The plan page, session 1 — THE PLAY'S ONE CLOCK, stepped by hand. No real time passes in this file.

import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pictures as ANSWERS } from '../__fixtures__/planPageAnswers.json';
import { mount } from '../__fixtures__/hubTestKit';
import { playOf } from './planPlayModel';
import usePlanPlay from './usePlanPlay';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/** A clock the test steps: how many frames are waiting, how many were ever asked for. */
function handClock() {
  const due = new Map();
  let id = 0;
  const clock = {
    asked: 0, now: 5_000,
    next: (run) => { id += 1; clock.asked += 1; due.set(id, run); return id; },
    cancel: (which) => { due.delete(which); },
    waiting: () => due.size,
    frame: (ms) => act(() => { clock.now += ms; const run = [...due.values()]; due.clear(); run.forEach((f) => f(clock.now)); }),
  };
  return clock;
}

let seen;
let clock;
let view;
const play = playOf(ANSWERS.naturalTurn);
function Probe({ of = play, reducedMotion = false }) { seen = usePlanPlay(of, { reducedMotion, clock }); return null; }
const at = () => seen.frame && [seen.frame.shown, seen.frame.lit];

beforeEach(() => { clock = handClock(); view = null; });
afterEach(() => { view?.unmount(); vi.restoreAllMocks(); });
const open = (props) => { view = mount(<Probe {...props} />); };

describe('the clock', () => {
  it('nothing is asked for until the press; then one frame at a time, and none once it has ended', () => {
    open();
    expect([seen.open, seen.frame, clock.asked]).toEqual([false, null, 0]);
    act(() => seen.press());
    expect([seen.open, seen.running, at(), clock.waiting()]).toEqual([true, true, [0, -1], 1]);
    let frames = 0;
    while (seen.running && frames < 5_000) { clock.frame(16); frames += 1; expect(clock.waiting()).toBe(seen.running ? 1 : 0); }
    expect([seen.frame.ended, seen.running, at(), clock.waiting(), clock.asked]).toEqual([true, false, [60, 4], 0, frames]);
    // It took as long as the play is, in the clock's own time (the first frame only says when it began).
    expect(Math.abs((frames - 1) * 16 - play.end)).toBeLessThanOrEqual(16);
  });
  it('a pause asks for none and keeps its place; the next press goes on from there; after the end it plays again', () => {
    open();
    act(() => seen.press());
    for (let i = 0; i < 40; i += 1) clock.frame(16);
    const kept = at();
    act(() => seen.press());
    expect([seen.running, at(), clock.waiting()]).toEqual([false, kept, 0]);
    act(() => seen.press());
    expect([seen.running, at(), clock.waiting()]).toEqual([true, kept, 1]);
    act(() => seen.seek(4));
    while (seen.running) clock.frame(80);
    act(() => seen.press());
    expect([seen.running, at()]).toEqual([true, [0, -1]]);
  });
  it('a tab that was away a minute goes on by one short step, never to the end', () => {
    open();
    act(() => seen.press());
    clock.frame(16); clock.frame(16);
    const [shown] = at();
    clock.frame(60_000);
    expect(seen.running).toBe(true);
    expect(at()[0] - shown).toBeLessThanOrEqual(2);
    // Nor back, if the clock itself steps back.
    const [then] = at();
    clock.frame(-9_000);
    expect(at()[0]).toBe(then);
  });
  it('a step\'s button: a play that is running runs on from it, one that is not stays there', () => {
    open();
    act(() => seen.seek(2));
    expect([seen.open, seen.running, at(), clock.asked]).toEqual([true, false, [60, 2], 0]);
    act(() => seen.press());
    act(() => seen.seek(1));
    expect([seen.running, at(), clock.waiting()]).toEqual([true, [60, 1], 1]);
    // Back to the first step the last candle is off the chart again.
    act(() => seen.seek(0));
    expect(at()).toEqual([59, 0]);
  });
  it('closed: no frame is left, and the next press starts it again', () => {
    open();
    act(() => seen.press());
    clock.frame(16);
    act(() => seen.close());
    expect([seen.open, seen.frame, clock.waiting()]).toEqual([false, null, 0]);
    act(() => seen.press());
    expect(at()).toEqual([0, -1]);
  });
  it('the page is left while it plays: no frame is left behind', () => {
    open();
    act(() => seen.press());
    clock.frame(16);
    view.unmount();
    view = null;
    expect(clock.waiting()).toBe(0);
  });
  it('another picture comes: the play of the first is over, and nothing of it runs on', () => {
    open();
    act(() => seen.press());
    clock.frame(16);
    view.rerender(<Probe of={playOf(ANSWERS.T1)} />);
    expect([seen.open, seen.running, clock.waiting()]).toEqual([false, false, 0]);
    act(() => seen.press());
    expect([seen.open, clock.waiting()]).toEqual([true, 1]);
    // The same picture drawn again changes nothing.
    open();
    act(() => seen.press());
    view.rerender(<Probe />);
    expect([seen.open, seen.running]).toEqual([true, true]);
  });
  it('with reduced motion no frame is ever asked for: it opens on its last moment, and a step goes to that step', () => {
    open({ reducedMotion: true });
    act(() => seen.press());
    expect([seen.running, at(), seen.frame.ended]).toEqual([false, [60, 4], true]);
    act(() => seen.seek(0));
    expect([seen.running, at()]).toEqual([false, [59, 0]]);
    // The one button goes on by a step at a time to the end, and from there to the first step again.
    const stops = [];
    for (let i = 0; i < 6; i += 1) { act(() => seen.press()); stops.push([...at(), seen.frame.ended]); }
    expect(stops).toEqual([[60, 1, false], [60, 2, false], [60, 3, false], [60, 4, false], [60, 4, true], [59, 0, false]]);
    expect([seen.running, clock.asked]).toEqual([false, 0]);
  });
  it('reduced motion that comes on while it plays: from the next press on nothing travels', () => {
    const running = () => { view?.unmount(); open(); act(() => seen.press()); clock.frame(16); view.rerender(<Probe reducedMotion />); expect(seen.running).toBe(true); };
    // The one button stops it where it is.
    running();
    const was = at();
    act(() => seen.press());
    expect([seen.running, at(), clock.waiting()]).toEqual([false, was, 0]);
    // A step's button goes to its step, and it does not run on from there.
    running();
    const { asked } = clock;
    act(() => seen.seek(1));
    expect([seen.running, at(), clock.waiting(), clock.asked]).toEqual([false, [60, 1], 0, asked]);
    act(() => seen.press());
    expect([seen.running, at(), clock.asked]).toEqual([false, [60, 2], asked]);
  });
  it('another thing plays on it: what a moment shows and where a part starts are the ones it was handed', () => {
    const words = { end: 300 };
    const own = { frameAt: (of, t) => ({ lit: Math.floor(t / 100), ended: t >= of.end }), momentOf: (_of, i) => i * 100 };
    function Other({ reducedMotion = false }) { seen = usePlanPlay(words, { reducedMotion, clock, ...own }); return null; }
    view = mount(<Other />);
    act(() => seen.press());
    clock.frame(16); clock.frame(80); clock.frame(80);
    expect([seen.running, seen.frame]).toEqual([true, { lit: 1, ended: false }]);
    act(() => seen.seek(2));
    expect([seen.running, seen.frame.lit]).toEqual([true, 2]);
    for (let i = 0; i < 4; i += 1) clock.frame(80);
    expect([seen.running, seen.frame, clock.waiting()]).toEqual([false, { lit: 3, ended: true }, 0]);
    // With reduced motion the one button goes from part to part by the same two.
    view.unmount(); view = mount(<Other reducedMotion />);
    const { asked } = clock;
    const stops = [];
    for (let i = 0; i < 3; i += 1) { act(() => seen.press()); stops.push(seen.frame.lit); }
    expect([stops, clock.asked]).toEqual([[3, 0, 1], asked]);
  });
  it('back to the start: open and still on its first moment, no frame left, and the next press plays it from there', () => {
    open();
    act(() => seen.press());
    for (let i = 0; i < 60; i += 1) clock.frame(16);
    act(() => seen.rewind());
    expect([seen.open, seen.running, at(), clock.waiting()]).toEqual([true, false, [0, -1], 0]);
    act(() => seen.press());
    expect([seen.running, at(), clock.waiting()]).toEqual([true, [0, -1], 1]);
    // From its end too, where a press alone would have played it again.
    while (seen.running) clock.frame(80);
    act(() => seen.rewind());
    expect([seen.running, seen.frame.ended, at()]).toEqual([false, false, [0, -1]]);
  });
  it('the app\'s own clock is the screen\'s frames, asked for once a press and stopped by the same number', () => {
    const [ask, stop] = [vi.spyOn(globalThis, 'requestAnimationFrame').mockReturnValue(41), vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {})];
    function Real() { seen = usePlanPlay(play); return null; }
    view = mount(<Real />);
    expect(ask).not.toHaveBeenCalled();
    act(() => seen.press());
    act(() => seen.press());
    expect([ask.mock.calls.length, stop.mock.calls]).toEqual([1, [[41]]]);
  });
});
