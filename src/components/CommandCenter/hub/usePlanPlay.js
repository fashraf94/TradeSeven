// src/components/CommandCenter/hub/usePlanPlay.js
//
// The plan page, session 1 — THE PLAY'S ONE CLOCK (the go of 23 Dec 2026, answer 6). It holds the moment; hub/planPlayModel.js says what the
// moment shows. One frame is asked for at a time, by a press or by the frame before it, and none while the play is closed, paused or ended.
//   - Monitoring in tabs (the go of 27 Dec 2026) plays two things of its own on it, the replay of a pattern and the words around the agent: it
//     hands in what a moment of them shows (`frameAt`) and where a part of them starts (`momentOf`). A plan's play is what it was without them.
//   - A frame moves the play on by at most MOST_MS, so a tab that was away goes on from where it was, never to the end.
//   - One effect, and all it does is stop: when the page is left, or when the picture is another one.
//   - With reduced motion no frame is ever asked for: the play opens on its last moment, a step's button goes to that step, and each press of
//     the one button after that goes on by one step, from the first.
//   - Tests hand in a clock and step it themselves (`clock`).

import { useEffect, useRef, useState } from 'react';
import { frameAt as planFrameAt, momentOf as planMomentOf } from './planPlayModel';

const MOST_MS = 80;
const FRAMES = /* @__PURE__ */ Object.freeze({
  next: (run) => requestAnimationFrame(run),
  cancel: (id) => cancelAnimationFrame(id),
});
const CLOSED = /* @__PURE__ */ Object.freeze({ open: false, running: false, t: 0 });

/** @param {object|null} play  playOf(picture); the same object as long as it is the same picture */
export default function usePlanPlay(play, { reducedMotion = false, clock = FRAMES, frameAt = planFrameAt, momentOf = planMomentOf } = {}) {
  const [kept, setKept] = useState(() => ({ play, ...CLOSED }));
  const frame = useRef(null);
  // Another picture: the play it was opened on is over. The state is set while it renders, the hub's own pattern.
  let now = kept;
  if (kept.play !== play) { now = { play, ...CLOSED }; setKept(now); }

  const halt = () => { if (frame.current !== null) clock.cancel(frame.current); frame.current = null; };
  useEffect(() => halt, [play]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Go to `t`, and on from it when `running`. */
  const go = (t, running) => {
    halt();
    const goes = running && !reducedMotion && t < play.end;
    setKept({ play, open: true, running: goes, t });
    if (!goes) return;
    let [at, was] = [t, null];
    const run = (stamp) => {
      at = Math.min(play.end, at + (was === null ? 0 : Math.min(MOST_MS, Math.max(0, stamp - was))));
      was = stamp;
      const more = at < play.end;
      frame.current = more ? clock.next(run) : null;
      setKept({ play, open: true, running: more, t: at });
    };
    frame.current = clock.next(run);
  };

  const ended = now.open && now.t >= play.end;
  return {
    open: now.open,
    running: now.running,
    frame: now.open ? frameAt(play, now.t) : null,
    /** The one button: open and play; stop where it is; go on; play again. */
    press: () => {
      if (now.running) go(now.t, false);
      else if (reducedMotion) go(now.open ? momentOf(play, ended ? 0 : frameAt(play, now.t).lit + 1) : play.end, false);
      else go(!now.open || ended ? 0 : now.t, true);
    },
    /** To the step in place `at`. A play that is running runs on from there. */
    seek: (at) => go(momentOf(play, at), now.running),
    /** Back to its first moment, open and still: the next press plays it from there. */
    rewind: () => go(0, false),
    close: () => { halt(); setKept({ play, ...CLOSED }); },
  };
}
