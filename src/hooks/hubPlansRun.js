// src/hooks/hubPlansRun.js
//
// The Plans tab, session 2 — WHAT MOVES A RUN while the hub is open (the go of 23 Dec 2026, section 4). The server decides every step
// of a run; the screen only asks for the next one. This is that asking, as a plain loop: no React, no network and no clock of its own.
// Its one caller, src/hooks/useHubPlans.js, hands it the two requests, the app's clock and whether the app is in view.
//
//   ONE ADVANCE AT A TIME, never two, for a sign-in: the one in flight is kept outside the loop, by key, because the hub is closed and
//   opened again as a player moves about the app. A hub opened while one is out follows it, and sends the next only when it is back.
//
//   WHEN THE NEXT ONE GOES. At once, unless: the server said a step was already running (`busy`); or the advance moved nothing (the
//   same `movedAt` as when it was sent). Then in five seconds. Never once the run is over.
//
//   THE LIGHT READ. While an advance is out, the run alone is read every five seconds, so a plan that is ahead shows its ticks before
//   the slowest one is back. One timer serves both waits: it is either between two advances or between two light reads.
//
//   NOTHING WHILE THE APP IS HIDDEN. An answer already asked for is still taken; nothing new is asked. On the return the run is read
//   once, and the loop goes on from what it says.
//
//   THE MINUTE'S LIMIT. The server takes ten requests of this kind a minute from one player, and Follow, Stop and a start are among
//   them. Five seconds between two advances can be twelve a minute, so the loop sends eight at most and waits for the rest of the
//   minute. A refusal for too many requests (another tab, another device) is a wait too, as long as the server asks.
//
//   A FAILURE STOPS IT: the connection cut, or the server's own failure. The last true state stays, `failed` says so, and nothing more
//   is asked until the player tries again or comes back to the app: `again()`, one read, then on.
//
// NEVER BACKWARDS. When an advance lands, every read asked for before it is out of date and dropped (`mark`). A run that is over never
// goes back to being in flight.

import { runOver } from '../services/directionPlansService';

/** After `busy`, after an advance that moved nothing, and between two light reads. */
export const RUN_WAIT_MS = 5_000;
/** The most advances in any minute, out of the server's ten. */
export const RUN_ADVANCES = /* @__PURE__ */ Object.freeze({ most: 8, inMs: 60_000 });

/** The advance in flight, by key: `{ runId, movedAt, answer }`, `movedAt` as it was when it was sent. */
const ADVANCING = /* @__PURE__ */ new Map();
/** When the last advances were sent, by key. */
const SENT = /* @__PURE__ */ new Map();

/** Tests only: what a fresh load of the app starts with. */
export function forgetRunLoopForTests() {
  ADVANCING.clear();
  SENT.clear();
}

/** How long until another advance may go. */
function capWaitOf(key, now) {
  const sent = (SENT.get(key) ?? []).filter((t) => now - t < RUN_ADVANCES.inMs && t <= now);
  SENT.set(key, sent);
  return sent.length < RUN_ADVANCES.most ? 0 : sent[sent.length - RUN_ADVANCES.most] + RUN_ADVANCES.inMs - now;
}

/**
 * @param {string} p.key                      the owner's key: one advance at a time for each
 * @param {(runId: string) => Promise} p.advance   and `read`: the two requests, each resolving as the service's do
 * @param {{ now: () => number, setTimer: Function, clearTimer: Function }} p.clock
 * @param {() => boolean} p.inView            the app can be seen
 * @param {(run: object, at: { returned: boolean }) => void} p.took   a newer state of the run; `returned`: read on coming back
 * @param {(run: object) => void} p.ended     the run is over, said once for each run
 * @param {(answer: object, run: object) => void} p.failed
 * @param {(on: boolean) => void} p.working   the agents are at work on it: false once an advance moved nothing, a failure stopped it or it
 *                                             ended; true again when one moves, is busy or takes longer than the first wait
 */
export function createRunLoop({ key, advance, read, clock, inView, took, ended, failed, working }) {
  let run = null;
  let here = true;
  let timer = null;
  let following = null;
  let mark = 0;
  let endSaid = null;
  // Where a failure left it: nothing goes on by itself until the player asks.
  let stuck = false;
  // The last advance moved nothing (a paused run is asked every five seconds): the next is no work until it moves or takes its time.
  let idle = false;

  const rest = () => {
    if (timer !== null) clock.clearTimer(timer);
    timer = null;
  };
  /** The one timer. Nothing is timed while the app is hidden: the return asks. */
  const later = (ms, next) => {
    rest();
    if (!here || !inView()) return;
    timer = clock.setTimer(() => {
      timer = null;
      if (here && inView()) next();
    }, ms);
  };

  function stop(answer) {
    rest();
    stuck = true;
    working(false);
    failed(answer, run);
  }

  /** Take a newer state. False when the run is over: there is nothing to go on with. */
  function take(next, returned = false) {
    if (run?.runId === next.runId && runOver(run) && !runOver(next)) return false;
    run = next;
    took(next, { returned });
    if (!runOver(next)) return true;
    rest();
    working(false);
    if (endSaid !== next.runId) {
      endSaid = next.runId;
      ended(next);
    }
    return false;
  }

  /** While an advance is out: the light read, every five seconds. */
  function watch() {
    later(RUN_WAIT_MS, async () => {
      idle = false;
      working(true);
      const at = mark;
      const answer = await read(run.runId);
      if (!here || at !== mark || following === null) return;
      if (answer.ok && !take(answer.run)) return;
      watch();
    });
  }

  async function follow(out) {
    if (following === out) {
      watch();
      return;
    }
    following = out;
    if (!idle) working(true);
    watch();
    const answer = await out.answer;
    if (following !== out) return;
    following = null;
    if (!here) return;
    rest();
    if (run?.runId !== out.runId) {
      // It moved another run (one that ended here meanwhile): it only held the next one back.
      go();
      return;
    }
    // Every read asked for before this answer is older than it.
    mark += 1;
    if (answer.ok) {
      stuck = false;
      if (!take(answer.run)) return;
      const moved = answer.run.movedAt !== out.movedAt;
      idle = !moved && !answer.busy;
      working(!idle);
      if (answer.busy || !moved) later(RUN_WAIT_MS, go);
      else go();
    } else if (runOver(run)) {
      // A light read has already said how it ended.
    } else if (answer.waitMs) later(answer.waitMs, go);
    else stop(answer);
  }

  /** The next step: follow the advance that is out, or send one. */
  function go() {
    if (!here || !inView() || run === null || runOver(run) || stuck) return;
    const out = ADVANCING.get(key);
    if (out) {
      follow(out);
      return;
    }
    const wait = capWaitOf(key, clock.now());
    if (wait > 0) {
      later(wait, go);
      return;
    }
    SENT.get(key).push(clock.now());
    const sent = { runId: run.runId, movedAt: run.movedAt, answer: null };
    ADVANCING.set(key, sent);
    sent.answer = advance(run.runId).then((answer) => {
      ADVANCING.delete(key);
      return answer;
    });
    follow(sent);
  }

  /** One read of the run, then on from what it says. */
  async function again({ returned = false } = {}) {
    if (!here || run === null || runOver(run)) return;
    rest();
    stuck = false;
    mark += 1;
    const at = mark;
    const answer = await read(run.runId);
    // An advance landed meanwhile: its answer is the newer one, and has gone on already.
    if (!here || at !== mark) return;
    if (answer.ok) {
      if (take(answer.run, returned)) go();
    } else if (answer.waitMs) later(answer.waitMs, () => again({ returned }));
    else stop(answer);
  }

  return {
    /** The run the tab was opened with, before its first read: if an advance of it is still out, its answer is taken here too. */
    open(next) {
      if (next === null || runOver(next)) return;
      run = next;
      if (ADVANCING.has(key)) follow(ADVANCING.get(key));
    },
    /** A run just started here, or named by a refused start. True when it had ended already, and `ended` has just said so. */
    begin(next) {
      const said = endSaid;
      mark += 1;
      stuck = false;
      idle = false;
      if (take(next)) go();
      return endSaid !== said;
    },
    /** What `sync` needs to tell an old read of the tab from a new one: call it as the read is sent. */
    mark: () => mark,
    /**
     * The run as a read of the whole tab holds it, asked for at `at`. Resolves what the tab should draw: the read's own run, or the
     * newer one this loop already has.
     */
    sync(next, at) {
      if (at !== mark && run !== null) return run;
      if (next === null) {
        rest();
        working(false);
        run = null;
        return null;
      }
      const same = run?.runId === next.runId;
      if (same && runOver(run) && !runOver(next)) return run;
      if (!same) stuck = false;
      run = next;
      if (runOver(next)) {
        // The tab was read with the end already in it: nothing more to ask for.
        rest();
        working(false);
        endSaid = next.runId;
      } else go();
      return next;
    },
    /** Try again, or the app coming back to the front. */
    again,
    /** Is there a run this loop is to keep moving? */
    inFlight: () => run !== null && !runOver(run),
    /** Did a failure stop it? And: let the next read of the tab set it going again. */
    stopped: () => stuck,
    free() { stuck = false; },
    /** The app was hidden: what was timed is dropped. */
    hide: rest,
    /** The hub is gone. An advance that is out is still kept, and followed by the next hub. */
    leave() {
      here = false;
      rest();
    },
  };
}
