// @vitest-environment jsdom
// src/components/shared/AnimatedScore.newest.test.jsx
//
// Pilot audit, item J: whatever the pace the numbers arrive at, the counter ENDS on the newest one.
//
// It did not, in two ways. A number that arrived in the first 0.4 seconds was reached and then overwritten, because the
// opening count-up (900 ms) finished after the change's own ramp (500 ms). And a score that went back to where it was
// while a ramp was still running was dropped, because "is this a change?" was asked against the number before the ramp.
//
// The real component, its clock stepped frame by frame. The frames themselves (two change ramps may overlap) are
// recorded in AnimatedScore.instant.test.jsx and did not move.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import AnimatedScore from './AnimatedScore';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let box;
let root;
beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T15:00:00Z') });
  box = document.createElement('div');
  root = createRoot(box);
});
afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
});

const show = (value, props = {}) => act(() => { root.render(<AnimatedScore value={value} defaultColor="#ffffff" {...props} />); });
const pass = (ms) => act(() => { vi.advanceTimersByTime(ms); });
const text = () => box.textContent;
const colour = () => box.firstChild.style.color;
const fresh = () => { act(() => root.unmount()); root = createRoot(box); };

/** Shows the numbers in order, `gaps[i]` ms after the one before, waits, and says what stays on screen. */
function endsOn(numbers, gaps, props) {
  fresh();
  numbers.forEach((n, i) => { if (i > 0) pass(gaps[i - 1]); show(n, props); });
  pass(5000);
  return text();
}

describe('the counter ends on the newest number it was given', () => {
  it('J1 12 on opening, then 45, arriving any time in the first 1.2 seconds', () => {
    const wrong = [];
    for (let delay = 0; delay <= 1200; delay += 25) {
      const shown = endsOn([12, 45], [delay]);
      if (shown !== '+45') wrong.push([delay, shown]);
    }
    expect(wrong).toEqual([]);
  });

  it('J2 12, then 30, then back to 12 before the ramp to 30 has finished', () => {
    const wrong = [];
    for (let gap = 25; gap <= 900; gap += 25) {
      const shown = endsOn([12, 30, 12], [3000, gap]);
      if (shown !== '+12') wrong.push([gap, shown]);
    }
    expect(wrong).toEqual([]);
  });

  it('J3 back to the opening number while the opening count-up is still running', () => {
    const wrong = [];
    for (let gap = 0; gap <= 900; gap += 25) {
      const shown = endsOn([12, 30, 12], [100, gap]);
      if (shown !== '+12') wrong.push([gap, shown]);
    }
    expect(wrong).toEqual([]);
  });

  it('J4 with two decimals, a pair that goes back and one that arrives early', () => {
    const wrong = [];
    for (let gap = 0; gap <= 900; gap += 25) {
      const back = endsOn([0.02, 0.03, 0.02], [3000, gap], { fractionDigits: 2 });
      const early = endsOn([0.02, 0.03], [gap], { fractionDigits: 2 });
      if (back !== '+0.02' || early !== '+0.03') wrong.push([gap, back, early]);
    }
    expect(wrong).toEqual([]);
  });

  it('J5 a hundred and twenty made-up runs of three to eight numbers at any pace', () => {
    // A fixed sequence, so a red names the same run every time.
    let seed = 20261228;
    const next = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return Math.floor((seed / 4294967296) * n); };
    const wrong = [];
    for (let run = 0; run < 120; run += 1) {
      const numbers = Array.from({ length: 3 + next(6) }, () => [12, 30, 45, -8, 0][next(5)]);
      const gaps = numbers.slice(1).map(() => next(1000));
      const last = numbers[numbers.length - 1];
      const shown = endsOn(numbers, gaps);
      if (shown !== `${last >= 0 ? '+' : ''}${last}`) wrong.push({ run, numbers, gaps, shown });
    }
    expect(wrong).toEqual([]);
  }, 30_000);

  it('J5b a change under a hundredth while the opening count-up runs does not stop it part way', () => {
    const wrong = [];
    for (let gap = 0; gap <= 900; gap += 25) {
      const shown = endsOn([12, 12.004], [gap]);
      if (shown !== '+12') wrong.push([gap, shown]);
    }
    expect(wrong).toEqual([]);
  });

  it.each([
    ['whole numbers', 12.49, 12.5, '+13', {}],                 // 12.5 - 12.49 is 0.00999… to a computer
    ['and back', 12.5, 12.49, '+12', {}],
    ['one decimal', 1.045, 1.0501, '+1.1%', { suffix: '%' }],
  ])('J5c a change under a hundredth that moves the digits counts: %s', (_what, before, after, shown, props) => {
    expect(endsOn([before, after], [3000], props)).toBe(shown);
  });

  it('J6 the flash says which way the score just moved, not which way it moved since the last finished ramp', () => {
    show(12); pass(3000);
    show(45); pass(100);
    show(30); pass(16);                              // down from 45, though still above 12
    expect(colour()).toBe('rgb(239, 68, 68)');       // activeDown
    pass(5000);
    expect(text()).toBe('+30');
  });
});

describe('CONTROL: what was right stays right', () => {
  it('JC1 one number: counted up to and kept', () => {
    show(12);
    expect(text()).toBe('+0');
    pass(300);
    const partWay = Number(text());
    expect(partWay).toBeGreaterThan(0);
    pass(3000);
    expect(text()).toBe('+12');
  });

  it('JC2 one change, long after opening', () => {
    show(12); pass(3000); show(45); pass(3000);
    expect(text()).toBe('+45');
  });

  it('JC4 a change of two tenths that leaves the digits alone still flashes', () => {
    show(12.1); pass(3000); show(12.3); pass(16);
    expect(colour()).not.toBe('rgb(255, 255, 255)');
    pass(5000);
    expect(text()).toBe('+12');
  });

  it('JC3 the same number again starts nothing', () => {
    show(12); pass(3000); show(12); pass(16);
    expect(colour()).toBe('rgb(255, 255, 255)');
    expect(text()).toBe('+12');
  });
});
