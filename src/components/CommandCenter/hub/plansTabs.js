// src/components/CommandCenter/hub/plansTabs.js
//
// The Plans tab — THE FIVE TABS, pure. Used only with the form switch on, and only for a player the server admits: Plans
// joins the book layout's four (hub/bookTabs.js, whose list and pin stay as they are) between Ideas and Setups.
//
// `plans` everywhere below is the hub's plans scope (HubPlansScope.jsx): `{ tab, pilot, read, … }`, or null outside it.
//
//   - which tabs there are, and which one a layout opens on: Plans for a pilot player, unless they had already picked another part of
//     today's hub before the layout arrived; the book layout's own rule for everyone else;
//   - the count on the tab: the server's number of plans to choose from, only above zero;
//   - what the notice asks of the player before anything else on the tab is theirs to use;
//   - the notice's sheet: a key of its own beside the book layout's (hub/useHubSheets.js opens any key), and when it has lapsed;
//   - when the phone's Deploy strip steps aside: on the Plans tab, unless a deployment is under way or has an answer to show.
// Reads only its arguments. No clock, no I/O.

import { BOOK_TABS, BOOK_TAB_ORDER, bookTabOf } from './bookTabs';

export const PLANS_TAB = 'plans';
export const PLANS_TAB_ORDER = /* @__PURE__ */ Object.freeze(['overview', 'ideas', 'plans', 'setups', 'partnership']);

/** The tabs a player has. */
export function hubTabOrderOf(plans) {
  return plans?.tab === true ? PLANS_TAB_ORDER : BOOK_TAB_ORDER;
}

/** The tab a layout opens on, from today's selection when it arrives. A pilot player who had picked nothing opens on Plans. */
export function openingTabOf(plans, selection) {
  const tab = bookTabOf(selection);
  return plans?.pilot === true && tab === BOOK_TABS.OVERVIEW ? PLANS_TAB : tab;
}

/** The tab drawn: a Plans tab that is no longer the player's (a read that took it away) falls back to the Overview. */
export function shownTabOf(plans, tab) {
  return tab === PLANS_TAB && plans?.tab !== true ? BOOK_TABS.OVERVIEW : tab;
}

/** The count on the Plans tab: the server's own, or null for none. */
export function plansCountOf(plans) {
  const n = plans?.read?.view?.counts?.toChoose;
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** What the notice asks. DONE: accepted, or none is asked of this player. */
export const NOTICE_STATES = /* @__PURE__ */ Object.freeze({ NOT_READY: 'not_ready', DUE: 'due', DONE: 'done' });

/** A pilot player whose answer carries no notice is not let past it: that answer cannot say they accepted. */
export function noticeStateOf(view) {
  const notice = view?.notice ?? null;
  if (notice === null) return view?.pilot === true ? NOTICE_STATES.NOT_READY : NOTICE_STATES.DONE;
  if (notice.accepted === true) return NOTICE_STATES.DONE;
  return notice.ready === true ? NOTICE_STATES.DUE : NOTICE_STATES.NOT_READY;
}

/** Has the server sent the player's plans? The answer before the note is accepted holds none of their numbers, and it is still the last one while the tab is read again after it. */
export function plansLoaded(view) {
  return Boolean(view) && view.counts.toChoose !== null && view.counts.following !== null;
}

/** Is there a plan to draw, in either half? */
export function plansAnyYet(view) {
  return plansLoaded(view) && (view.rows.length > 0 || view.counts.toChoose > 0 || view.counts.following > 0);
}

/**
 * No plans yet: the server's own numbers say none, and there is no run. An answer without those numbers (the one before the notice, still
 * shown while the tab is read again after it) says nothing about plans.
 */
export function plansNoneYet(view) {
  return view?.run === null && view.rows.length === 0 && view.counts.toChoose === 0 && view.counts.following === 0;
}

export const PLANS_SHEETS = /* @__PURE__ */ Object.freeze({ NOTICE: 'plansNotice' });

/** The notice's sheet has nothing left to ask (it was accepted, or this player's read changed): the shell closes it as it renders. */
export function plansSheetLapsed(plans, sheet) {
  return sheet.sheet === PLANS_SHEETS.NOTICE && (plans?.tab !== true || noticeStateOf(plans.read?.view) !== NOTICE_STATES.DUE);
}

/** The strip's states (hub/deployDisplay.js) that keep it on the Plans tab: a deployment under way, or one with an answer to show. */
export const STRIP_STAYS = /* @__PURE__ */ Object.freeze(['submitting', 'verifying', 'finishing', 'confirmed', 'existing', 'failed', 'uncertain']);

/** The phone's Plans tab, in the page's words: the strip draws nothing in any other state. It stays mounted, so nothing of it resets. */
export function stripAsideCss() {
  return `[data-hub-strip]${STRIP_STAYS.map((state) => `:not([data-hub-strip="${state}"])`).join('')} { display: none !important; }`;
}
