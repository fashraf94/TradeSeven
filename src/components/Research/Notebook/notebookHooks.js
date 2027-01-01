// src/components/Research/Notebook/notebookHooks.js
//
// What the notebook's screens hold beside their drawing: the size of a picture's room, whether there is to be less motion, what a part of a picture
// said, where the focus goes when what held it is gone, the moment after something opens, and the one clock.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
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

const asksForLess = () => (typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null);
const onAsked = (tell) => {
  const asked = asksForLess();
  asked?.addEventListener('change', tell);
  return () => asked?.removeEventListener('change', tell);
};
/** Whether the device asks for less motion, and again when that changes: Framer's own hook keeps the answer it got first. Without a browser nothing moves. */
export const useLessMotion = () => useSyncExternalStore(onAsked, () => Boolean(asksForLess()?.matches), () => true);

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

/** What a note is read on: the page beside the notebook, or the one that lies over it. */
const READ = '[data-notebook-right], [data-notebook-page]';

/**
 * The focus stays in the notebook when what held it goes: a layer hands it back to what opened it, and everything else, or a layer whose opener is
 * gone too, to `rest(read)`, which hears whether it was on a note that is read. It is taken from nobody: what has it elsewhere on the page keeps
 * it, and so does a page that nothing had it on.
 *   - Safari gives a button that is pressed no focus, and a screen reader may press one from somewhere else. So `from` is told of the opener at its
 *     press: what opens takes the focus. And `hold` is told of the press that shuts a layer: when nothing has the focus then, it was in here. No
 *     other press counts, or each of them would take a reader's place on the page to the top of the notebook.
 *   - A layer also comes when the room turns, and nobody pressed anything: `comes` is its `arrive`, and takes the focus only if it was in here.
 *   - React hears no blur from what it takes away itself, so `held` still says that the focus was in here.
 */
export function useKeptFocus(layered, rest) {
  const held = useRef(false);
  const read = useRef(false);
  const opener = useRef(null);
  const was = useRef(false);
  const hold = () => { if (document.activeElement === document.body) held.current = true; };
  const comes = useCallback((el) => { if (held.current) arrive(el); }, []);
  useLayoutEffect(() => {
    const back = was.current && !layered && opener.current?.isConnected ? opener.current : null;
    was.current = layered;
    if (held.current && document.activeElement === document.body) (back ?? rest(read.current))?.focus({ preventScroll: true });
  });
  return {
    from: (event) => { opener.current = event.currentTarget; held.current = true; },
    hold,
    comes,
    keep: {
      onFocus: ({ target }) => { held.current = true; read.current = target.closest(READ) !== null; },
      // A window that is left keeps its focus where it was, though that is a blur too.
      onBlur: (event) => { held.current = event.currentTarget.contains(document.activeElement); },
    },
  };
}

const SETTLE_MS = 400;

/**
 * The second tap of a double one lands on what has just come, or on what was under it, and nobody meant that. So when something came or went
 * (`settle`), no press is taken for a moment after the last one. `still` hears every press, and says whether it held it. A press is held or taken
 * as a whole, from its start: that is its pointer, since a finger sends its mouse down and its click together, as it lifts. And its mouse down is
 * held too, or it would take the focus from the box that has just opened. The click of a key or a screen reader has no start.
 */
export function useSettle() {
  const last = useRef(-Infinity);        // the last press that was taken: its start, and then its end
  const turned = useRef(false);          // whether something came or went since it began
  const down = useRef(null);             // whether the press that is down was taken
  const still = (event) => {
    const starts = event.type === 'pointerdown';
    const so = !starts && event.detail > 0 ? down.current : null;
    const taken = so ?? !(turned.current && event.timeStamp < last.current + SETTLE_MS);
    if (starts || event.type === 'click') down.current = starts ? taken : null;
    if (taken) {
      if (so === null) turned.current = false;
      last.current = event.timeStamp;
    } else if (!starts) {
      event.preventDefault();
      event.stopPropagation();
    }
    return !taken;
  };
  return { settle: () => { turned.current = true; }, still };
}

/* ---- the clock ---- */

const MOST_MS = 80;
const FRAMES = Object.freeze({ now: () => performance.now(), next: (run) => requestAnimationFrame(run), cancel: (id) => cancelAnimationFrame(id) });

/**
 * THE ONE CLOCK, of "Watch it fill". It holds the moment; notebookModel.js (`fillOf`, `fillAt`) says what that moment shows. It asks for one
 * frame at a time, and for none while nothing plays.
 *   - A frame moves the year on by at most MOST_MS, so a tab that was away goes on from where it was, never to the end.
 *   - With reduced motion no frame is asked for: each press goes on by one note, and the one after the last ends it. Turned on in the middle, it
 *     stops the frames where they are; turned off, they go on from there.
 *   - Another notebook ends it.
 *   - It takes a note from nobody who reads it: with somebody on its page (`reading`) it ends there, and does not go on to the next one.
 *   - Whoever presses right behind an end that came by itself meant to stop the year: for a moment no other one begins.
 *   - Tests hand in a clock and step it themselves (`clock`).
 * @param {object|null} fill   fillOf(notebook, dates); the same object as long as it is the same notebook
 * @param {() => boolean} p.reading         whether somebody is on the page of the note that shows
 * @param {(id: string) => void} p.onRest   it ended, or was stopped, on this note
 * @returns {{ t: number|null, last: boolean, press: () => void, stop: () => void }}   `t` is null while nothing plays; `last`: no note comes after this one
 */
export function useYearPlay(fill, { reducedMotion = false, reading = null, onRest = null, clock = FRAMES } = {}) {
  const [kept, setKept] = useState({ fill, t: null });
  const frame = useRef(null);
  const over = useRef(-Infinity);        // when it ended by itself
  const t = kept.fill === fill ? kept.t : null;

  const halt = () => { if (frame.current !== null) clock.cancel(frame.current); frame.current = null; };
  const rest = (of, at) => { halt(); setKept({ fill, t: null }); onRest?.(fillAt(of, at).id); };
  useLayoutEffect(() => {
    if (kept.fill !== fill && kept.t !== null) rest(kept.fill, kept.t);
    return halt;
  }, [fill]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = (from) => {
    let [at, was] = [from, null];
    const end = (on) => { over.current = clock.now(); rest(fill, on); };
    const tick = (stamp) => {
      const next = at + (was === null ? 0 : Math.min(MOST_MS, stamp - was));
      was = stamp;
      if (next >= fill.end) { end(fill.end); return; }
      if (reading?.() && fillAt(fill, next).id !== fillAt(fill, at).id) { end(at); return; }
      at = next;
      setKept({ fill, t: at });
      frame.current = clock.next(tick);
    };
    halt();
    setKept({ fill, t: from });
    frame.current = clock.next(tick);
  };
  useEffect(() => { if (reducedMotion) halt(); else if (t !== null) run(t); }, [reducedMotion]); // eslint-disable-line react-hooks/exhaustive-deps
  const after = t === null ? fill?.steps[0] : fill.steps.find((one) => one.starts > t);
  const next = () => { if (after) setKept({ fill, t: after.starts }); else rest(fill, fill.end); };

  return {
    t,
    last: t !== null && !after,
    press: () => { if (!fill) return; if (reducedMotion) next(); else if (t !== null) rest(fill, t); else if (clock.now() >= over.current + SETTLE_MS) run(0); },
    stop: () => { if (t !== null) rest(fill, t); },
  };
}
