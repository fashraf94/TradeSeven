// src/components/Research/Notebook/notebookHooks.js
//
// What the notebook's screens hold beside their drawing: the size of a picture's room, what a part of a picture said, where the focus goes back
// to, the moment after a layer opens, and the one clock.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { fillAt } from './notebookModel.js';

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

/** What a part of a note's picture said. It is gone as soon as another note stands there, or the same one as it read on another day. */
export function useSaid(note) {
  const [kept, setKept] = useState({ note, says: null });
  if (kept.note !== note) setKept({ note, says: null });
  const say = useCallback((says) => setKept({ note, says }), [note]);
  return [kept.note === note ? kept.says : null, say];
}

/* ---- layers ---- */

/** Given to a control's ref, which React calls once as it comes: it takes the focus, in a box with words behind the last of them. */
export const arrive = (el) => {
  el?.focus({ preventScroll: true });
  el?.setSelectionRange?.(el.value.length, el.value.length);
};

/**
 * Hands the focus back once a layer is gone: to what opened it, or to `home` when that is gone as well. The opener is told here at the press,
 * because Safari does not focus it.
 */
export function useReturn(open, home) {
  const from = useRef(null);
  const was = useRef(false);
  useLayoutEffect(() => {
    if (was.current && !open) {
      (from.current?.isConnected ? from.current : home.current)?.focus({ preventScroll: true });
      from.current = null;
    }
    was.current = open;
  }, [open, home]);
  return (event) => { from.current = event.currentTarget; };
}

const SETTLE_MS = 400;

/**
 * The second tap of a double one lands on what has just come, or on what was under it, and nobody meant that: for a moment no press is taken.
 * It is held from its start, or it would take the focus from the box that has just opened.
 */
export function useSettle() {
  const until = useRef(-Infinity);
  const hold = (event) => { if (event.timeStamp < until.current) { event.preventDefault(); event.stopPropagation(); } };
  return { settle: (event) => { until.current = event.timeStamp + SETTLE_MS; }, still: { onMouseDownCapture: hold, onClickCapture: hold } };
}

/* ---- the clock ---- */

const MOST_MS = 80;
const FRAMES = Object.freeze({ next: (run) => requestAnimationFrame(run), cancel: (id) => cancelAnimationFrame(id) });

/**
 * THE ONE CLOCK, of "Watch it fill". It holds the moment; notebookModel.js (`fillOf`, `fillAt`) says what that moment shows. It asks for one
 * frame at a time, and for none while nothing plays.
 *   - A frame moves the year on by at most MOST_MS, so a tab that was away goes on from where it was, never to the end.
 *   - With reduced motion no frame is asked for: each press goes on by one note, and the one after the last ends it. Turned on in the middle, it
 *     stops the frames where they are.
 *   - Another notebook ends it.
 *   - Tests hand in a clock and step it themselves (`clock`).
 * @param {object|null} fill   fillOf(notebook, dates); the same object as long as it is the same notebook
 * @param {(id: string) => void} p.onRest   it ended, or was stopped, on this note
 * @returns {{ t: number|null, last: boolean, press: () => void, stop: () => void }}   `t` is null while nothing plays; `last`: no note comes after this one
 */
export function useYearPlay(fill, { reducedMotion = false, onRest = null, clock = FRAMES } = {}) {
  const [kept, setKept] = useState({ fill, t: null });
  const frame = useRef(null);
  const t = kept.fill === fill ? kept.t : null;

  const halt = () => { if (frame.current !== null) clock.cancel(frame.current); frame.current = null; };
  const rest = (of, at) => { halt(); setKept({ fill, t: null }); onRest?.(fillAt(of, at).id); };
  useLayoutEffect(() => {
    if (kept.fill !== fill && kept.t !== null) rest(kept.fill, kept.t);
    return halt;
  }, [fill]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (reducedMotion) halt(); }, [reducedMotion]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = () => {
    let [at, was] = [0, null];
    const tick = (stamp) => {
      at += was === null ? 0 : Math.min(MOST_MS, stamp - was);
      was = stamp;
      if (at >= fill.end) { rest(fill, fill.end); return; }
      setKept({ fill, t: at });
      frame.current = clock.next(tick);
    };
    halt();
    setKept({ fill, t: 0 });
    frame.current = clock.next(tick);
  };
  const after = t === null ? fill?.steps[0] : fill.steps.find((one) => one.starts > t);
  const next = () => { if (after) setKept({ fill, t: after.starts }); else rest(fill, fill.end); };

  return {
    t,
    last: t !== null && !after,
    press: () => { if (!fill) return; if (reducedMotion) next(); else if (t === null) run(); else rest(fill, t); },
    stop: () => { if (t !== null) rest(fill, t); },
  };
}
