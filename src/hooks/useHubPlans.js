// src/hooks/useHubPlans.js
//
// The Plans tab — ITS READ AND ITS ACTIONS, for the connected hub's scope (src/components/CommandCenter/HubPlansScope.jsx, its one
// caller). The read says who the player is (may they use the tab; are they a pilot player) and holds everything the tab draws. Keyed by
// the signed-in owner and their auth epoch (src/services/authIdentity.js), so an answer asked for one identity is never drawn
// for the next: the read is judged against the current key in render, before any effect runs.
//
// THE WHOLE TAB IS READ ON THESE TRIGGERS ONLY: mount and a change of owner; `refresh()` (Try again); the app coming back to the front
// with no run in flight (one focus and one visibility listener, removed on unmount; one read for the two together); after the notice is
// accepted, or refused by the server; once a start is answered (the day's count changed); when a plan of the run finishes (it goes to the
// board at once and waits for no other; once for each, and again at the run's next move if that read failed); when a run ends; and after
// Follow or Stop (the counts and the rows are the server's). Nothing is asked for while the app is hidden: a read that falls then is owed,
// and made on the return.
//   - A 404 is "not for you", settled: that player is not asked again until the app is loaded again, whatever they open or
//     close. It is remembered outside the component, by uid, because the hub is unmounted and mounted again as a player
//     moves about the app; so a 404 counts even when the hub that asked has gone, and an open one takes it at
//     its next step (a return, Try again, accepting) instead of asking.
//   - A failed read keeps the last good answer and says so (`error`). With no good answer yet the status is `error`, and the
//     next return to the app asks again. Try again takes the line away while it asks, so a second failure is seen and heard.
//   - The last good answer is kept outside the component too, for the current owner only, so a hub that is opened again draws
//     the same layout at once and reads behind it. With it is kept that this owner had no book (`noBook`, from the book's own read,
//     which is not kept when it is a 404), so a pilot player's hub does not start as today's each time it is opened.
//   - A plan followed after the last good answer was read is not in it. Until the next one comes it says so itself (`followedSince`), so nobody
//     takes it for "none".
//   - An answer asked for by a hub that has gone, or for another owner, changes nothing but the 404s above and, for a yes
//     to the notice or a run's own answers, that owner's kept answer.
//
// THE RUN (session 2). Moving it is src/hooks/hubPlansRun.js, a plain loop: one advance at a time, five seconds after a `busy` or one that
// moved nothing, a light read every five seconds while one is out, nothing while the app is hidden. It lives here, not on the tab's
// panel, so a run goes on while the player looks at another tab of the hub. Its one timer is this file's. `run.jump` counts the
// returns to the app: the tab then draws the run where it is, without playing what was missed.
//
// A START (`start`) sends a new request id for each press. When no answer said whether the last press was taken (the connection cut, the
// server failing part way), the same words sent again are that press again, with its id, so it cannot be paid for twice. Where the thought
// came from (`startedFrom`) is part of what a press says: with another thought, or another place, it is a new press. One start at a time for
// a sign-in, kept outside the component as the acceptance is.
//
// A COMPANY THE LAST RUN FOUND (`fill`): a tap on it puts its text in the box, in place of the words there and of what they came from. It sends
// nothing. The box then holds something to send and has the focus, so the second press of a double one, which can land on its button, is no start.
//
// ONE PLAN (`page`): opened by a tap on its row, read from the tap itself. Follow and Stop are the player's taps and nothing else's. Stop
// reads the plan again just before, because a check raises its revision.
//
// ITS CHART (`page.chart`) is asked for once, as the page opens, beside the plan's own read: neither waits for the other, and a chart that is
// refused or fails holds nothing back. Never by a timer, and not again after Follow or Stop, nor when the plan's own read is tried again; only
// "Try again" on its own card asks again. The server's "off" is remembered by uid until the app is loaded again, as its 404 is: from then on
// no page asks. A plan that has ended has no picture, so none is asked for.
//
// A FOLLOWED PLAN'S MONITORING (`monitor`, with `monitoring`, what can be asked of it): the one row that is open, opened by a tap on it. Its
// panel is read once, from the tap; again only for a Try again, and when a read of the tab shows the plan in a newer revision (a check ran
// meanwhile) or comes on another market day than the panel's: its days are counted from that one. The player's answers are their taps and
// nothing else's, one at a time, and each brings the panel back as it is after it; the tab is read again when the plan itself changed. What
// an answer did is held until the player reads on (`heard`), and a read that was out before the answer changes nothing. Stop reads the panel
// again just before, for the revision, as above. A press of Check again keeps its id until an answer says what became of it, so the same
// press is never two requests. The replay is asked for on its own button alone, and kept while the row is open.
//
// ACCEPTING THE NOTICE (`accept`) sends the version the player was shown, one request at a time for that sign-in: a hub opened
// again while it is out follows the same request and never sends a second. When the server takes it, the answer is put on the last
// good read at once, so a failed read afterwards never shows the note a second time, and then the tab is read again. It starts
// nothing: no run, no direction.
//
// It is mounted only behind the form switch's literal (SHARED_RESEARCH_FORM_MODE), so with the switch off no request is made.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ONBOARDING_GUIDE_ENABLED } from '../config/onboardingGuideFlags';
import { PLAN_PATTERN_STATE_ENABLED } from '../config/planPatternStateFlags';
import { useAuthIdentity } from '../services/authIdentity';
import {
  acceptPlansNotice, advancePlansRun, answerPlanPanel, followPlan, newRequestId, readDirectionPlans, readFollowedPlan, readPatternReplay, readPlanChart, readPlanPanel, readPlansRun,
  readPlanToChoose, runOver, startPlansRun, stopFollowingPlan,
} from '../services/directionPlansService';
import { createRunLoop, forgetRunLoopForTests } from './hubPlansRun';

/**
 * THE PATTERN'S STATE ON A FOLLOWED ROW, THE SCREEN'S SIDE OF ITS SWITCH (the plan thread's page of Dec 31, 2026, part 1): the switch, read as
 * each answer of the tab is taken, and only a literal true is on. Off, the server sends no piece. Were one sent all the same, it is dropped
 * here, before anything of the hub holds the answer, so no screen is handed one to draw. An answer that holds no piece is handed on as the
 * very object it is. The gate stands here and in no file under the hub's own directory, and not in the tab's client, which reads no switch.
 */
const patternIsOn = () => PLAN_PATTERN_STATE_ENABLED === true;
const holdsPiece = (row) => row !== null && typeof row === 'object' && Object.hasOwn(row, 'pattern');
const withoutPiece = (row) => { if (!holdsPiece(row)) return row; const { pattern: _pattern, ...rest } = row; return rest; };
const patternGated = (out) => (patternIsOn() || out?.ok !== true || !Array.isArray(out.view?.rows) || !out.view.rows.some(holdsPiece)
  ? out
  : { ...out, view: { ...out.view, rows: out.view.rows.map(withoutPiece) } });

/** A focus and a visibility change arrive together on a return: one read for both. */
export const PLANS_REFOCUS_QUIET_MS = 2000;
/** A press this soon after a tap filled the box is the second half of that tap: two presses this close are one double click. No start goes out then, whatever it was pressed with. */
export const SAME_TAP_MS = 500;

const NONE = Object.freeze([]);
const IDLE = Object.freeze({ key: null, status: 'idle', view: null, error: null, endOf: null, landed: NONE });
const NOT_ASKING = Object.freeze({ key: null, busy: false, error: null });
const NO_RUN = Object.freeze({ key: null, working: false, waits: false, error: null, jump: 0 });
const NOT_ASKED = Object.freeze({ ids: NONE, failed: false, at: null });

/** The players the server answered 404 to since the app was loaded, by uid; and those it said the chart is off for. */
const NOT_ADMITTED = /* @__PURE__ */ new Set();
const NO_CHARTS = /* @__PURE__ */ new Set();
/** The current owner's last good answer, by key; another owner's clears it. */
const LAST_GOOD = /* @__PURE__ */ new Map();

/** The current owner, by key, when their book read last said there is no book. */
const NO_BOOK = /* @__PURE__ */ new Set();
/** The acceptance in flight, by key: the request outlives the hub that sent it. A start is kept the same way. */
const ACCEPTING = /* @__PURE__ */ new Map();
const STARTING = /* @__PURE__ */ new Map();
/** The last press whose answer never came, by key: what it asked for, its id, its words, and the run the tab held before it. */
const UNANSWERED = /* @__PURE__ */ new Map();
/** The presses of Check again that no answer has settled, by owner, plan and update: each one's id. */
const ASKED_AGAIN = /* @__PURE__ */ new Map();
/** Where the owner is on Connections and what they have seen there, by key, for as long as the app is loaded: the hub goes away with every other screen. Another owner's clears it. */
const WALKS = /* @__PURE__ */ new Map();
const NOBODYS_WALK = /* @__PURE__ */ Object.freeze({ current: null });

/** Tests only: what a fresh load of the app starts with. */
export function forgetHubPlansForTests() {
  for (const kept of [NOT_ADMITTED, NO_CHARTS, LAST_GOOD, NO_BOOK, ACCEPTING, STARTING, UNANSWERED, ASKED_AGAIN, WALKS]) kept.clear();
  forgetRunLoopForTests();
}

/** The ref that holds the owner's walk: the one it was, or a new one in the place of another owner's. */
function walkOf(key) {
  if (key === null) return NOBODYS_WALK;
  if (!WALKS.has(key)) {
    WALKS.clear();
    WALKS.set(key, { current: null });
  }
  return WALKS.get(key);
}

/** The box with nothing in it. */
const NO_DRAFT = /* @__PURE__ */ Object.freeze({ text: '', offer: null });
/** The words as the server keeps them, near enough to know them again (it takes out brackets, and the space around them). */
const plainOf = (words) => (words ?? '').replace(/[<>{}\s]/g, '');
/** Was a press whose answer never came taken after all? A run that was not there before it, from its own words. */
const wasTaken = (press, run) => Boolean(press && run) && run.runId !== press.before && plainOf(run.direction) === plainOf(press.text);
/** With the onboarding guide a press can carry a thought too: the same words from another one are another press, and that one was not taken. */
const fromOf = (from) => `${from?.place ?? ''} ${plainOf(from?.thought)}`;
const tookThought = (press, run) => wasTaken(press, run) && fromOf(JSON.parse(press.what).startedFrom) === fromOf(run.startedFrom);

/** The app's clock, for the run's loop: the one timer of the Plans tab. */
const REAL_CLOCK = /* @__PURE__ */ Object.freeze({
  now: () => Date.now(),
  setTimer: (next, ms) => setTimeout(next, ms),
  clearTimer: (id) => clearTimeout(id),
});
const inView = () => document.visibilityState !== 'hidden';
/** The market day in New York, which a followed plan's panel counts its days from. It is compared with itself alone, and never said. */
const marketDay = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

/** The server's yes, put on the last good answer; never on a note of another version, nor on another owner's. */
function markAccepted(key, version) {
  const kept = LAST_GOOD.get(key);
  if (kept?.view.notice?.version !== version) return;
  LAST_GOOD.set(key, { ...kept, view: { ...kept.view, notice: { ...kept.view.notice, accepted: true } } });
}

/** A newer state of the run, put on an answer already read; a run that is over never goes back. */
function withRun(read, run) {
  if (!read?.view) return read;
  const was = read.view.run;
  if (was?.runId === run.runId && runOver(was) && !runOver(run)) return read;
  return { ...read, view: { ...read.view, run } };
}
function keepRun(key, run) {
  if (LAST_GOOD.has(key)) LAST_GOOD.set(key, withRun(LAST_GOOD.get(key), run));
}

/** The plans of a run that are finished, by id. */
const finishedIn = (run) => (run?.forms ?? []).filter((form) => form.state === 'finished').map((form) => form.sessionId);
/** The plans the rows hold, by the same id: a plan's id is its session's. */
const idsOf = (rows) => rows.map((row) => row.sessionId ?? row.planId);
/**
 * Did a plan finish while the server made this read? It reads the rows first and the run after, so the answer can say that the run is over and
 * have no row for its last plan. That plan is on no board yet: it stays in the run, and the tab is read once more. Not for a plan known to be
 * finished when the read was asked for (`ids`), nor for a run whose end was known before: its row has left the list since.
 */
function isTorn({ run, rows }, { ids, held, last }) {
  if (!runOver(run)) return false;
  const goingOn = (held?.runId === run.runId && !runOver(held)) || (last?.view.run?.runId === run.runId && last.endOf !== run.runId);
  const known = [...idsOf(rows), ...ids];
  return goingOn && finishedIn(run).some((id) => !known.includes(id));
}
/** Served before the read drawn now, though asked for after it: a plan that one had on the board is still in the making here, with no row. */
const isBehind = ({ run, rows }, landed) => (run?.forms ?? []).some((form) => form.state !== 'finished' && landed.includes(form.sessionId) && !idsOf(rows).includes(form.sessionId));

const LOADING_CHART = /* @__PURE__ */ Object.freeze({ status: 'loading' });
/** A plan's chart from its answer: the picture, why there is none, or that it could not be read. Off is no chart at all. */
function chartIs(out) {
  if (!out.ok) return { status: 'error' };
  if (out.picture) return { status: 'ready', picture: out.picture };
  return out.code === 'off' ? null : { status: 'refused', code: out.code };
}

/** What a failed request says: the server's own line when it sent one, and whether the connection was cut. */
const errorOf = (out) => ({ network: out.network === true, message: out.message ?? null });

/** Is `panel`, asked for on the market day `on`, newer than the one that stands? */
const isNewer = (panel, on, now) => panel.rev > now.panel.rev || (panel.rev === now.panel.rev && on > now.readOn);

/** Refusals of a panel's read or answer after which the tab itself is not what it was. */
const PANEL_LOST = ['notice_needed', 'plan_not_found', 'plan_stale'];
/** Did an answer say what became of a press of Check again? One that was taken is held by the update it was given on, when there is one. */
function isSettled(out, updateId) {
  if (!out.ok) return !out.network && !out.unsure && !out.waitMs;
  const { request } = out.done;
  return request === 'sent' ? updateId === null || out.panel.update?.answers.includes('check_again') === true : request !== null;
}

/** Refusals of a start after which the tab's own numbers may have changed, so it is read again. */
const START_CHANGED = ['run_in_flight', 'daily_limit', 'month_limit', 'research_paused', 'notice_needed'];
/** Refusals of a run's own request that only a read of the whole tab can explain. */
const RUN_LOST = ['notice_needed', 'run_not_found'];

function startOf(uid, key) {
  if (!key) return IDLE;
  if (NOT_ADMITTED.has(uid)) return { ...IDLE, key, status: 'off' };
  return LAST_GOOD.get(key) ?? { ...IDLE, key, status: 'loading' };
}

/**
 * @param {{ noBook?: boolean|null }} p   what the book's read says now: no book (true), a book (false), or not known (null)
 * An error is `{ network: boolean, message: string|null }`, or null.
 * @returns {{
 *   read: { status: 'idle'|'loading'|'ready'|'off'|'error', view: object|null, error: object|null, endOf: string|null, landed: string[], followedSince?: true },
 *   hadNoBook: boolean,
 *   refresh: () => void,
 *   accept: (version: number) => void,
 *   accepting: { busy: boolean, error: object|null },
 *   run: { working: boolean, waits: boolean, error: object|null, jump: number },
 *   start: (p: { text: string, offerId?: string|null, startedFrom?: { place: string, thought: string }|null }) => Promise<boolean>,
 *   starting: { busy: boolean, error: object|null },
 *   draft: { current: { text: string, offer: object|null, from?: object|null, next?: object } }, cleared: number,   the words in the box (with the guide: the
 *           thought they came from too, and what the box has after them), and how often they were taken out of it
 *   fill: (text: string, offer?: object|null) => void, filled: number,   puts a company the last run found in the box, or a place's words and the offer they are; and how often that was done
 *   board: { current: object|null },   what the player last picked on the board
 *   walk: { current: object|null },   where the player is on Connections (hub/connectionsModel.js), and what they have seen there, until the app is loaded again
 *   arriving: { current: 'page'|'box'|{ row: string }|null },   what Plans or Monitoring gives the focus to when it is drawn next, dropped as it is given:
 *           the plan's page just asked for, the box, or a followed plan's row
 *   page: { id: string, kind: 'choose'|'followed', status: 'loading'|'ready'|'error', facts: object|null, busy: 'follow'|'stop'|null, error: object|null, said: string|null,
 *           chart: { status: 'loading'|'ready'|'refused'|'error', picture?: object, code?: string }|null }|null,   no chart: it is off, or the plan has ended
 *   openPage: (row: object) => void, retryChart: () => void, closePage: () => void, follow: () => Promise<boolean>, stopFollowing: () => Promise<boolean>,   true once the plan is another thing than it was: its control has gone
 *   monitor: { id: string, status: 'loading'|'ready'|'error', panel: object|null, readOn: string|null, error: object|null, busy: 'keep'|'again'|'mark'|'stop'|null,
 *              done: { op: string, request: string|null, allowedFrom: string|null }|null, gone: boolean,   `gone`: the update that was answered is no longer there
 *              replay: { status: 'loading'|'ready'|'refused'|'error', replay?: object, code?: string }|null }|null,   the followed row that is open
 *   monitoring: { open: (row: object) => void, arrive: (row: object, ids: string[]) => void, close: () => void, retry: () => void, answer: (p: { op: string, mark?: string }) => Promise<boolean>, heard: () => void, replay: () => void },
 * }}  `endOf`: the run whose end the last read of the whole tab already knew, so its plans are among the rows; `landed`: every plan whose
 *     row a read of the tab has held; `followedSince`: a plan was followed after this was read, and its row comes with the next read
 */
export default function useHubPlans({ noBook = null } = {}) {
  const identity = useAuthIdentity();
  const uid = identity?.resolved === true && typeof identity.uid === 'string' ? identity.uid : null;
  const key = uid ? `${uid}:${identity.authEpoch ?? ''}` : null;
  const [read, setRead] = useState(() => startOf(uid, key));
  const [accepting, setAccepting] = useState(NOT_ASKING);
  const [starting, setStarting] = useState(NOT_ASKING);
  const [run, setRun] = useState(NO_RUN);
  const [page, setPage] = useState(null);
  const [monitor, setMonitor] = useState(null);
  const [cleared, setCleared] = useState(0);
  const [filled, setFilled] = useState(0);
  const keyRef = useRef(key);
  keyRef.current = key;
  // Whether this hub is still there, and its reads by number: how many it asked for, and the newest whose answer stands.
  const hereRef = useRef(false);
  const seqRef = useRef(0);
  const landedRef = useRef(0);
  // The newest read that was asked for when a plan was followed last: it, and each before it, may be without that plan's row.
  const followedRef = useRef(0);
  const lastRef = useRef(0);
  const owedRef = useRef(false);
  // The newest read of the tab, by its number, while it is out: a run in flight goes on from it, whatever it says.
  const outRef = useRef(0);
  // The finished plans the newest read of the tab was asked with; `failed`: it did not come, and `at` is when the run had last moved then.
  const askedRef = useRef(NOT_ASKED);
  // The run's loop, for this owner; whether the app was hidden since it last asked; the words in the box; the board's choices; what
  // the tab gives the focus to; the page that is open; and the followed row that is.
  const loopRef = useRef(null);
  const awayRef = useRef(false);
  const draft = useRef(NO_DRAFT);
  const filledAtRef = useRef(-Infinity);
  const board = useRef(null);
  const arriving = useRef(null);
  const pageRef = useRef(null);
  const monitorRef = useRef(null);
  const walk = walkOf(key);
  // How many answers the player sent there: a read asked for before the last of them is older than what it brought.
  const answersRef = useRef(0);
  // The market day on which the last answer was refused because the plan is not what was shown, until it is read again: a read asked for that day keeps the line.
  const staleRef = useRef(null);
  // The player closed a followed plan's row: until the hub is left, none opens by itself.
  const closedRef = useRef(false);

  const mine = useCallback(() => hereRef.current && keyRef.current === key, [key]);

  const clearDraft = useCallback(() => {
    draft.current = ONBOARDING_GUIDE_ENABLED ? draft.current.next ?? NO_DRAFT : NO_DRAFT;
    setCleared((n) => n + 1);
  }, []);

  const fill = useCallback((text, offer = null) => {
    draft.current = { ...NO_DRAFT, text, offer };
    filledAtRef.current = performance.now();
    setFilled((n) => n + 1);
  }, []);

  const refused = useCallback(() => {
    landedRef.current = seqRef.current;
    LAST_GOOD.clear();
    loopRef.current?.sync(null, loopRef.current.mark());
    setRead((prev) => (prev.key === key && prev.status === 'off' ? prev : { ...IDLE, key, status: 'off' }));
  }, [key]);

  // ── a followed plan's monitoring: what is read of it ───────────────────────

  /** The row that is open changes only by its own answers, as the page does (onPage below). */
  const watch = useCallback((next) => {
    monitorRef.current = next;
    setMonitor(next);
  }, []);
  const onMonitor = useCallback((opened) => mine() && monitorRef.current?.opened === opened, [mine]);

  /**
   * Its panel, for the opening `opened`. A read the player did not ask for (`quiet`) leaves what is shown when it fails, and gives way to an
   * answer, and to another read that was quicker, unless it brings something newer. With `keeps` the line of a refusal, which is why it was
   * read, stays beside the new panel, unless the player has read on from it since.
   */
  const readMonitor = useCallback(async (opened, id, { quiet = false, keeps = false } = {}) => {
    const [readOn, answers, stood] = [marketDay(), answersRef.current, monitorRef.current.panel];
    const out = await readPlanPanel({ planId: id });
    if (out.off) NOT_ADMITTED.add(uid);
    if (!onMonitor(opened)) return out;
    const now = monitorRef.current;
    const isPassed = out.ok && now.panel !== stood && !isNewer(out.panel, readOn, now);
    const isLate = quiet && (now.busy || answersRef.current !== answers || isPassed);
    if (out.off) refused();
    else if (out.ok && !isLate) {
      staleRef.current = null;
      watch({ ...now, status: 'ready', panel: out.panel, readOn, error: keeps ? now.error : null, done: null, gone: keeps && now.gone, replay: null });
    } else if (!out.ok && !quiet) watch({ ...now, status: 'error', error: errorOf(out) });
    return out;
  }, [uid, watch, onMonitor, refused]);

  /** A read of the tab shows the open plan in a newer revision than its panel, or on another day than that was read on: the panel is read again. */
  const keepUp = useCallback((rows) => {
    const now = monitorRef.current;
    const row = now?.key === key && now.status === 'ready' && !now.busy ? rows.find((one) => one.kind === 'followed' && one.planId === now.id) : null;
    if (row && (row.rev > now.panel.rev || now.readOn !== marketDay())) readMonitor(now.opened, now.id, { quiet: true, keeps: staleRef.current === marketDay() });
  }, [key, readMonitor]);

  /**
   * `returned`: made on coming back to the app, so what it brings is drawn at once and nothing is played (`jump`). `once`: made for a torn
   * answer (isTorn). It asks for no other: a run that keeps moving under each read would have it read the tab again and again.
   */
  const load = useCallback(async function readTab({ returned = false, once = false } = {}) {
    if (!key) return;
    if (NOT_ADMITTED.has(uid)) {
      refused();
      return;
    }
    owedRef.current = !inView();
    if (owedRef.current) return;
    const seq = ++seqRef.current;
    const at = loopRef.current?.mark();
    lastRef.current = Date.now();
    outRef.current = seq;
    const ids = finishedIn(loopRef.current?.held());
    askedRef.current = { ...NOT_ASKED, ids };
    const out = patternGated(await readDirectionPlans());
    if (outRef.current === seq) outRef.current = 0;
    if (mine() && seq <= landedRef.current) return;
    if (out.off) NOT_ADMITTED.add(uid);
    if (!mine()) return;
    /** The run does not wait for the tab: with nothing drawn from this read, nothing else would move it on. */
    const goOn = () => {
      const loop = loopRef.current;
      if (loop.inFlight() && !loop.stopped() && (returned || !loop.moving())) loop.again({ returned });
    };
    if (out.off) {
      refused();
    } else if (out.ok) {
      const landed = LAST_GOOD.get(key)?.landed ?? NONE;
      if (isBehind(out.view, landed)) {
        goOn();
        return;
      }
      landedRef.current = seq;
      const torn = isTorn(out.view, { ids, held: loopRef.current.held(), last: LAST_GOOD.get(key) });
      const next = {
        key,
        status: 'ready',
        view: { ...out.view, run: loopRef.current.sync(out.view.run, at, { returned }) },
        error: null,
        endOf: runOver(out.view.run) && !torn ? out.view.run.runId : null,
        // One that leaves the list later never goes back into its run.
        landed: [...new Set([...landed, ...idsOf(out.view.rows)])],
        ...(seq <= followedRef.current ? { followedSince: true } : null),
      };
      LAST_GOOD.clear();
      LAST_GOOD.set(key, next);
      setRead(next);
      keepUp(next.view.rows);
      if (torn && !once && seq === seqRef.current) readTab({ once: true });
      // A line about the run ("this is the last update we have") goes once the run is over, or is another one.
      const { stopped } = loopRef.current;
      setRun((prev) => (returned || (prev.error && !stopped()) ? { ...prev, key, error: stopped() ? prev.error : null, jump: prev.jump + (returned ? 1 : 0) } : prev));
      // A press whose answer never came was taken after all: its run is here. The next press is a new one, and its words are done with.
      const press = STARTING.has(key) ? null : UNANSWERED.get(key);
      const taken = ONBOARDING_GUIDE_ENABLED ? tookThought(press, next.view.run) : wasTaken(press, next.view.run);
      if (taken) {
        UNANSWERED.delete(key);
        if (draft.current.text === press.text) clearDraft();
      }
      const inFlight = loopRef.current.inFlight();
      // Nor is "still working on your last direction" true once no run is in flight.
      setStarting((prev) => ((prev.error?.unanswered && (taken || inFlight)) || (prev.error?.inFlight && !inFlight) ? NOT_ASKING : prev));
    } else if (seq === seqRef.current) {
      setRead((prev) => (prev.key === key && prev.status === 'ready' ? { ...prev, error: errorOf(out) } : { ...IDLE, key, status: 'error', error: errorOf(out) }));
      askedRef.current = { ...askedRef.current, failed: true, at: loopRef.current.held()?.movedAt ?? null };
      goOn();
    }
  }, [key, uid, mine, refused, clearDraft, keepUp]);

  /** Has a plan of the run finished whose row the tab does not hold, and was not asked for? After a read that failed, from the run's next move. */
  const owesRow = useCallback((next) => {
    const { ids, failed, at } = askedRef.current;
    const known = [...idsOf(LAST_GOOD.get(key)?.view.rows ?? NONE), ...(failed && next.movedAt !== at ? NONE : ids)];
    return finishedIn(next).some((id) => !known.includes(id));
  }, [key]);

  const refresh = useCallback(() => {
    const loop = loopRef.current;
    const failed = read.key === key && read.error !== null;
    setRead((prev) => (prev.key === key && prev.status === 'ready' && prev.error ? { ...prev, error: null } : prev));
    setRun((prev) => (prev.error ? { ...prev, error: null } : prev));
    if (loop?.inFlight()) loop.again();
    if (failed || !loop?.inFlight()) load();
  }, [key, read, load]);

  const followAccept = useCallback(async (request) => {
    setAccepting({ key, busy: true, error: null });
    const out = await request;
    if (!mine()) return;
    setAccepting(out.ok || out.off ? NOT_ASKING : { key, busy: false, error: errorOf(out) });
    if (out.off) {
      refused();
      return;
    }
    if (out.ok) {
      // A read asked for before the acceptance would still say "not accepted": none of those out now counts.
      landedRef.current = seqRef.current;
      setRead((prev) => LAST_GOOD.get(key) ?? prev);
      loopRef.current?.free();
    }
    // After a refusal too: the version may be the reason (a new note since this read). A cut connection says nothing about it.
    if (!out.network) load();
  }, [key, load, mine, refused]);

  const accept = useCallback((version) => {
    if (!key || ACCEPTING.has(key)) return;
    if (NOT_ADMITTED.has(uid)) {
      refused();
      return;
    }
    const request = acceptPlansNotice({ version }).then((out) => {
      ACCEPTING.delete(key);
      if (out.off) NOT_ADMITTED.add(uid);
      if (out.ok) markAccepted(key, out.notice.version);
      return out;
    });
    ACCEPTING.set(key, request);
    followAccept(request);
  }, [key, uid, followAccept, refused]);

  // ── a start ──────────────────────────────────────────────────────────────

  const followStart = useCallback(async (request) => {
    setStarting({ key, busy: true, error: null });
    const out = await request;
    if (!mine()) return false;
    const unanswered = out.network === true || out.unsure === true;
    setStarting(out.ok || out.off ? NOT_ASKING : { key, busy: false, error: { ...errorOf(out), unanswered, inFlight: out.code === 'run_in_flight' } });
    if (out.off) {
      refused();
      return false;
    }
    if (out.ok) clearDraft();
    // Started here, or the one already in flight that the refusal names: that run is the one to follow.
    const reads = seqRef.current;
    if (out.run) loopRef.current.begin(out.run);
    // A run that comes with a finished plan, or ended, has had the tab read just now.
    if (seqRef.current === reads && (out.ok || START_CHANGED.includes(out.code))) load();
    return out.ok;
  }, [key, load, mine, refused, clearDraft]);

  /** `onOut` is called as the start goes out. One that is held back calls nothing. */
  const start = useCallback(async ({ text, offerId = null, startedFrom = null, onOut = null }) => {
    if (!key || STARTING.has(key) || loopRef.current?.inFlight() || performance.now() - filledAtRef.current < SAME_TAP_MS) return false;
    if (NOT_ADMITTED.has(uid)) {
      refused();
      return false;
    }
    onOut?.();
    // By its two names and in one order: the text below says whether two presses are the same one.
    const from = startedFrom ? { startedFrom: { place: startedFrom.place, thought: startedFrom.thought } } : {};
    const what = JSON.stringify({ ...(offerId ? { offerId } : { text }), ...from });
    const last = UNANSWERED.get(key);
    const requestId = last?.what === what ? last.requestId : newRequestId();
    UNANSWERED.set(key, last?.what === what ? last : { what, requestId, text, before: LAST_GOOD.get(key)?.view.run?.runId ?? null });
    const request = startPlansRun({ requestId, text, offerId, ...from }).then((out) => {
      STARTING.delete(key);
      // Too many requests says nothing about the press before it: that one may have been taken.
      if (!out.network && !out.unsure && !out.waitMs) UNANSWERED.delete(key);
      if (out.off) NOT_ADMITTED.add(uid);
      if (out.run) keepRun(key, out.run);
      return out;
    });
    STARTING.set(key, request);
    return followStart(request);
  }, [key, uid, followStart, refused]);

  // ── one plan ─────────────────────────────────────────────────────────────

  /** The page that is open changes only by its own answers: one closed, or opened since, takes none of an older one's. */
  const turn = useCallback((next) => {
    pageRef.current = next;
    setPage(next);
  }, []);
  const onPage = useCallback((opened) => mine() && pageRef.current?.opened === opened, [mine]);

  const askChart = useCallback(async (opened, id) => {
    const out = await readPlanChart({ id });
    if (out.off) NOT_ADMITTED.add(uid);
    if (out.code === 'off') NO_CHARTS.add(uid);
    if (!onPage(opened)) return;
    if (out.off) refused();
    else turn({ ...pageRef.current, chart: chartIs(out) });
  }, [uid, turn, onPage, refused]);

  const retryChart = useCallback(() => {
    const now = pageRef.current;
    if (now?.chart?.status !== 'error') return;
    // Switched off, or stopped on this very page, since it failed: there is none to ask for.
    const none = NO_CHARTS.has(uid) || (now.kind === 'followed' && now.facts?.following === false);
    turn({ ...now, chart: none ? null : LOADING_CHART });
    if (!none) askChart(now.opened, now.id);
  }, [uid, turn, askChart]);

  const openPage = useCallback(async (row) => {
    if (!key) return;
    const id = row.kind === 'followed' ? row.planId : row.sessionId;
    const was = pageRef.current;
    // The plan's own read once more is the same opening: its chart is not in it, and stays as it is or on its way.
    const again = was?.status === 'error' && was.key === key && was.id === id;
    const opened = again ? was.opened : {};
    const asks = !again && !row.ended && !NO_CHARTS.has(uid);
    turn({ key, opened, id, kind: row.kind, row, status: 'loading', facts: null, busy: null, error: null, said: null, chart: again ? was.chart : asks ? LOADING_CHART : null });
    if (asks) askChart(opened, id);
    const out = row.kind === 'followed' ? await readFollowedPlan({ planId: id }) : await readPlanToChoose({ sessionId: id });
    if (out.off) NOT_ADMITTED.add(uid);
    if (!onPage(opened)) return;
    if (out.off) refused();
    else turn({ ...pageRef.current, ...(out.ok ? { status: 'ready', facts: out.page } : { status: 'error', error: errorOf(out) }) });
  }, [key, uid, turn, onPage, refused, askChart]);

  const closePage = useCallback(() => turn(null), [turn]);

  /** A plan was followed: the last good answer is older than that, the one kept for the next hub too, and so is every read that is still out. */
  const markFollowed = useCallback(() => {
    if (mine()) followedRef.current = seqRef.current;
    const marked = (kept) => (kept?.key === key && kept.view ? { ...kept, followedSince: true } : kept);
    if (LAST_GOOD.has(key)) LAST_GOOD.set(key, marked(LAST_GOOD.get(key)));
    setRead(marked);
  }, [key, mine]);

  /** One tap on the page's own control: `ask` makes its requests, and the page then shows the plan as the server says it is. */
  const act = useCallback(async (busy, ask) => {
    const now = pageRef.current;
    if (!now || now.busy || now.status !== 'ready') return false;
    let changed = false;
    turn({ ...now, busy, error: null, said: null });
    const out = await ask(now);
    if (out.off) NOT_ADMITTED.add(uid);
    if (onPage(now.opened)) {
      if (out.off) {
        refused();
        return false;
      }
      const facts = out.page ?? pageRef.current.facts;
      changed = facts.kind !== now.kind || facts.following !== now.facts.following;
      // What it did is the newest line of the plan's own story.
      turn({ ...pageRef.current, busy: null, facts, id: facts.id, kind: facts.kind, error: out.ok ? null : errorOf(out), said: out.ok ? facts.story.at(-1)?.text ?? null : null });
    }
    // The counts and the rows are the server's, whether or not the page is still open. A hub that has gone by then asks for nothing.
    if (!out.off && (out.ok || out.page)) {
      if (busy === 'follow' && out.page?.following) markFollowed();
      if (mine()) load();
    }
    return changed;
  }, [uid, turn, onPage, mine, refused, load, markFollowed]);

  const follow = useCallback(() => act('follow', ({ id }) => followPlan({ sessionId: id })), [act]);

  const stopFollowing = useCallback(() => act('stop', async ({ id }) => {
    // A check raises the plan's revision, so the one to stop is read just before.
    const now = await readFollowedPlan({ planId: id });
    return now.ok && now.page.following ? stopFollowingPlan({ planId: id, rev: now.page.rev }) : now;
  }), [act]);

  // ── a followed plan's monitoring: what the player does ─────────────────────

  /** One row at a time: another one takes its place. The tab is read again for a refusal that says it is not what it was. */
  const openMonitor = useCallback(async (row) => {
    if (!key || row.kind !== 'followed') return;
    const opened = {};
    watch({ key, opened, id: row.planId, status: 'loading', panel: null, readOn: null, error: null, busy: null, done: null, gone: false, replay: null });
    const out = await readMonitor(opened, row.planId);
    if (onMonitor(opened) && PANEL_LOST.includes(out.code)) load();
  }, [key, watch, readMonitor, onMonitor, load]);

  const closeMonitor = useCallback(() => {
    closedRef.current = true;
    watch(null);
  }, [watch]);

  /**
   * The player arrives at the rows: `row` opens by itself while none is open and the player has closed none. `ids` are all the plans the tab holds:
   * one that was open and is not among them has left the list, so it is open no more. A plan followed a moment ago is still one to choose there.
   */
  const arriveAt = useCallback((row, ids) => {
    if (monitorRef.current !== null && !ids.includes(monitorRef.current.id)) watch(null);
    if (monitorRef.current === null && !closedRef.current) openMonitor(row);
  }, [watch, openMonitor]);

  const retryMonitor = useCallback(() => {
    const now = monitorRef.current;
    if (now?.status !== 'error') return;
    watch({ ...now, status: 'loading', error: null });
    readMonitor(now.opened, now.id);
  }, [watch, readMonitor]);

  /** The player read on: what the last answer did, or why it was refused, is said no more. */
  const heard = useCallback(() => {
    const now = monitorRef.current;
    if (now?.status === 'ready' && (now.done !== null || now.error !== null || now.gone)) watch({ ...now, done: null, error: null, gone: false });
  }, [watch]);

  /** One answer: true when the server took it. Its panel stands in place of the one that was answered, and a refusal keeps that one. */
  const answerPanel = useCallback(async ({ op, mark }) => {
    const now = monitorRef.current;
    if (now?.status !== 'ready' || now.busy) return false;
    const updateId = now.panel.update?.updateId ?? null;
    const press = `${key} ${now.id} ${updateId ?? ''}`;
    const readOn = marketDay();
    answersRef.current += 1;
    staleRef.current = null;
    watch({ ...now, busy: op, done: null, error: null, gone: false });
    let out;
    if (op === 'stop') {
      // As the plan's own page does: the revision to stop is read just before. One that has ended since is shown as it is, and nothing is sent.
      const read = await readPlanPanel({ planId: now.id });
      out = read.ok && read.panel.following ? await answerPlanPanel({ op, planId: now.id, updateId, rev: read.panel.rev }) : read;
    } else {
      if (op === 'again' && !ASKED_AGAIN.has(press)) ASKED_AGAIN.set(press, newRequestId());
      out = await answerPlanPanel({ op, planId: now.id, updateId, mark, requestId: ASKED_AGAIN.get(press) });
      if (op === 'again' && isSettled(out, updateId)) ASKED_AGAIN.delete(press);
    }
    if (out.off) NOT_ADMITTED.add(uid);
    if (onMonitor(now.opened)) {
      if (out.off) {
        refused();
        return false;
      }
      const gone = out.code === 'update_not_found';
      const was = monitorRef.current;
      const error = out.ok || gone ? null : errorOf(out);
      watch({ ...was, busy: null, ...(out.panel ? { panel: out.panel, readOn } : null), done: out.done ?? null, gone, error });
      // Refused because the plan or its update is not what was shown: what it is now, under the line that says so.
      if (gone || out.code === 'plan_stale') {
        staleRef.current = marketDay();
        readMonitor(now.opened, now.id, { quiet: true, keeps: true });
      }
    }
    // The rows and the counts are the server's, whether or not the row is still open.
    if (mine() && !out.off && (out.ok ? out.panel.rev !== now.panel.rev || out.panel.following !== now.panel.following : PANEL_LOST.includes(out.code))) load();
    return out.done !== undefined;
  }, [key, uid, watch, onMonitor, mine, readMonitor, refused, load]);

  const askReplay = useCallback(async () => {
    const now = monitorRef.current;
    if (now?.status !== 'ready' || now.panel.pattern?.replay !== true || ['loading', 'ready'].includes(now.replay?.status)) return;
    const asked = { status: 'loading' };
    watch({ ...now, replay: asked });
    const out = await readPatternReplay({ planId: now.id });
    if (out.off) NOT_ADMITTED.add(uid);
    // Not over a panel read since: that one's replay is another night's.
    if (!onMonitor(now.opened) || monitorRef.current.replay !== asked) return;
    if (out.off) refused();
    else watch({ ...monitorRef.current, replay: !out.ok ? { status: 'error' } : out.replay ? { status: 'ready', replay: out.replay } : { status: 'refused', code: out.code } });
  }, [uid, watch, onMonitor, refused]);

  const monitoring = useMemo(() => ({ open: openMonitor, arrive: arriveAt, close: closeMonitor, retry: retryMonitor, answer: answerPanel, heard, replay: askReplay }), [openMonitor, arriveAt, closeMonitor, retryMonitor, answerPanel, heard, askReplay]);

  useEffect(() => {
    hereRef.current = true;
    const loop = createRunLoop({
      // The player's own, whatever sign-in it is: an advance that is out stays theirs, and the server counts by player too.
      key: uid,
      clock: REAL_CLOCK,
      inView,
      advance: (runId) => advancePlansRun({ runId }).then((out) => {
        if (out.off) NOT_ADMITTED.add(uid);
        // Not over a run begun since.
        if (out.ok && LAST_GOOD.get(key)?.view.run?.runId === runId) keepRun(key, out.run);
        return out;
      }),
      read: (runId) => readPlansRun({ runId }),
      took: (next, { returned }) => {
        keepRun(key, next);
        setRead((prev) => (prev.key === key ? withRun(prev, next) : prev));
        setRun((prev) => ({ ...prev, key, error: null, jump: prev.jump + (returned ? 1 : 0) }));
        // A run that is over has the tab read by its end.
        if (!runOver(next) && owesRow(next)) load();
      },
      ended: () => {
        // "Your agents are still working on your last direction" is not true any more.
        setStarting((prev) => (prev.error?.inFlight ? NOT_ASKING : prev));
        load();
      },
      failed: (out) => {
        if (out.off) {
          NOT_ADMITTED.add(uid);
          refused();
          return;
        }
        setRun((prev) => ({ ...prev, key, error: errorOf(out) }));
        if (RUN_LOST.includes(out.code)) load();
      },
      working: (on, waits = false) => setRun((prev) => (prev.key === key && prev.working === on && prev.waits === waits ? prev : { ...prev, key, working: on, waits })),
    });
    loopRef.current = loop;
    awayRef.current = false;
    outRef.current = 0;
    draft.current = NO_DRAFT;
    board.current = null;
    arriving.current = null;
    turn(null);
    watch(null);
    closedRef.current = false;
    const gone = () => {
      hereRef.current = false;
      loop.leave();
    };
    const kept = startOf(uid, key);
    setRead(kept);
    setRun(NO_RUN);
    if (!key || NOT_ADMITTED.has(uid)) return gone;
    loop.open(kept.view?.run ?? null);
    load();
    if (ACCEPTING.has(key)) followAccept(ACCEPTING.get(key));
    if (STARTING.has(key)) followStart(STARTING.get(key));
    const again = () => {
      if (!inView()) {
        awayRef.current = awayRef.current || loop.inFlight();
        loop.hide();
        return;
      }
      // What was filled meanwhile is lit at once, also when the run has ended and there is nothing left to ask it.
      const away = awayRef.current;
      awayRef.current = false;
      if (away) setRun((prev) => ({ ...prev, key, jump: prev.jump + 1 }));
      if (loop.inFlight() && !owedRef.current) {
        // In view all along, and moving, or a read of the tab is out to move it: nothing was missed.
        if (!away && (loop.moving() || outRef.current > 0)) return;
        loop.again({ returned: true });
        return;
      }
      if (!owedRef.current && Date.now() - lastRef.current < PLANS_REFOCUS_QUIET_MS) return;
      loop.free();
      load({ returned: true });
    };
    window.addEventListener('focus', again);
    document.addEventListener('visibilitychange', again);
    return () => {
      gone();
      window.removeEventListener('focus', again);
      document.removeEventListener('visibilitychange', again);
    };
  }, [key, uid, load, owesRow, followAccept, followStart, refused, turn, watch]);

  useEffect(() => {
    if (!key || noBook === null) return;
    NO_BOOK.clear();
    if (noBook) NO_BOOK.add(key);
  }, [key, noBook]);

  return {
    // A read of another key is never drawn, not even for the one frame before the effect runs.
    read: read.key === key ? read : startOf(uid, key),
    hadNoBook: key !== null && NO_BOOK.has(key),
    refresh,
    accept,
    accepting: accepting.key === key ? accepting : NOT_ASKING,
    run: run.key === key ? run : NO_RUN,
    start,
    starting: starting.key === key ? starting : NOT_ASKING,
    draft,
    cleared,
    fill,
    filled,
    board,
    walk,
    arriving,
    page: page?.key === key ? page : null,
    openPage,
    retryChart,
    closePage,
    follow,
    stopFollowing,
    monitor: monitor?.key === key ? monitor : null,
    monitoring,
  };
}
