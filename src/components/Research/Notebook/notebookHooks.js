// src/components/Research/Notebook/notebookHooks.js
//
// What the notebook's screens hold beside their drawing: the size of a picture's room, where the focus goes back to, and the one clock.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** The size of what `ref` is on; `usual` until that is known, and where there is no layout to measure. */
export function useBox(usual) {
  const ref = useRef(null);
  const [box, setBox] = useState(usual);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () => {
      const [w, h] = [el.clientWidth, el.clientHeight];
      if (w > 0 && h > 0) setBox((was) => (was.w === w && was.h === h ? was : { w, h }));
    };
    read();
    if (typeof ResizeObserver !== 'function') return undefined;
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, box];
}

/** Given to a control's ref, which React calls once as it comes: it takes the focus. */
export const arrive = (el) => el?.focus({ preventScroll: true });

/** Hands the focus back to what opened a layer, once that layer is gone. The opener is told here at the press: Safari does not focus it. */
export function useReturn(open) {
  const from = useRef(null);
  useLayoutEffect(() => {
    if (open || !from.current) return;
    from.current.focus({ preventScroll: true });
    from.current = null;
  }, [open]);
  return (event) => { from.current = event?.currentTarget ?? null; };
}

const MOST_MS = 80;
const FRAMES = Object.freeze({ next: (run) => requestAnimationFrame(run), cancel: (id) => cancelAnimationFrame(id) });

/**
 * THE ONE CLOCK, of "Watch it fill". It holds the moment; notebookModel.js (`fillOf`, `fillAt`) says what that moment shows. It asks for one
 * frame at a time, and for none while nothing plays.
 *   - A frame moves the year on by at most MOST_MS, so a tab that was away goes on from where it was, never to the end.
 *   - With reduced motion no frame is ever asked for: each press goes on by one note, and the one after the last ends it.
 *   - Tests hand in a clock and step it themselves (`clock`).
 * @param {object|null} fill   fillOf(notebook, dates); the same object as long as it is the same notebook
 * @param {(t: number) => void} p.onRest   it ended, or was stopped, at `t`
 * @returns {{ t: number|null, press: () => void, stop: () => void }}   `t` is null while nothing plays
 */
export function useYearPlay(fill, { reducedMotion = false, onRest = null, clock = FRAMES } = {}) {
  const [kept, setKept] = useState({ fill, t: null });
  const frame = useRef(null);
  // Another notebook: what was played is over.
  const t = kept.fill === fill ? kept.t : null;

  const halt = () => { if (frame.current !== null) clock.cancel(frame.current); frame.current = null; };
  useEffect(() => halt, [fill]); // eslint-disable-line react-hooks/exhaustive-deps

  const rest = (at) => { halt(); setKept({ fill, t: null }); onRest?.(at); };
  const run = () => {
    let [at, was] = [0, null];
    const tick = (stamp) => {
      at += was === null ? 0 : Math.min(MOST_MS, stamp - was);
      was = stamp;
      if (at >= fill.end) { rest(fill.end); return; }
      setKept({ fill, t: at });
      frame.current = clock.next(tick);
    };
    halt();
    setKept({ fill, t: 0 });
    frame.current = clock.next(tick);
  };
  const next = () => {
    const step = t === null ? fill.steps[0] : fill.steps.find((one) => one.starts > t);
    if (step) setKept({ fill, t: step.starts }); else rest(fill.end);
  };

  return {
    t,
    press: () => { if (!fill) return; if (reducedMotion) next(); else if (t === null) run(); else rest(t); },
    stop: () => { if (t !== null) rest(t); },
  };
}
