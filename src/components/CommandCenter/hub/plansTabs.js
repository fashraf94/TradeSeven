// src/components/CommandCenter/hub/plansTabs.js
//
// The Plans tab — THE FIVE TABS, pure. Used only with the form switch on, and only for a player the server admits. Their hub has Monitoring, the
// plans they follow, in the place of Ideas, and Plans, only for finding new ones, after it (the founder's decision of Dec 28, 2026). The book
// layout's four (hub/bookTabs.js) and their pin stay as they are, Ideas with them, for everyone else.
// SOME HAVE A SIXTH, Connections, between Plans and Setups (the plan thread's page of Dec 30, 2026): of the players with the five, the ones its
// switch names (src/config/connectionsFlags.js). For anyone else the five are as they are.
//
// `plans` everywhere below is the hub's plans scope (HubPlansScope.jsx): `{ tab, pilot, read, … }`, or null outside it.
//
//   - which tabs there are, and which one a layout opens on: Plans for a pilot player, unless they had already picked another part of
//     today's hub before the layout arrived; the book layout's own rule for everyone else;
//   - WHERE A DOOR LEADS (`shownTabOf`), the one rule that knows the orders: every door to Ideas leads to Plans for a player with the five, and
//     a player without them is never left on Monitoring or Plans. One to Connections leads to Plans for a player who has no Connections, and to
//     the Overview where there is no Plans;
//   - the count on the tab: the server's number of plans to choose from, only above zero;
//   - what the notice asks of the player before anything else on the tab is theirs to use;
//   - the notice's sheet: a key of its own beside the book layout's (hub/useHubSheets.js opens any key), and when it has lapsed;
//   - when the phone's Deploy strip steps aside: on Plans, Monitoring and Connections, unless a deployment is under way or has an answer to show.
// Reads only its arguments. No clock, no I/O.

import { CONNECTIONS_MODE } from '../../../config/connectionsFlags';
import { BOOK_TABS, BOOK_TAB_ORDER, bookTabOf } from './bookTabs';
import { BOARD_HALVES } from './planBoardModel';

export const PLANS_TAB = 'plans';
export const MONITORING_TAB = 'monitoring';
export const PLANS_TAB_ORDER = /* @__PURE__ */ Object.freeze(['overview', 'monitoring', 'plans', 'setups', 'partnership']);
export const CONNECTIONS_TAB = 'connections';
export const CONNECTIONS_TAB_ORDER = /* @__PURE__ */ Object.freeze(['overview', 'monitoring', 'plans', 'connections', 'setups', 'partnership']);

/** The two that read the player's plans: one frame draws both, behind one gate (sections/PlansTab.jsx). */
export const isPlansSection = (tab) => tab === PLANS_TAB || tab === MONITORING_TAB;

/**
 * Has the player the sixth? Of those with the five: at 'listed' the ones whose own answer says that they were not invited, which is not the scope's
 * `pilot` (that one says that there is no idea book); at 'everyone' all of them.
 */
export const hasConnections = (plans) => plans?.tab === true && (CONNECTIONS_MODE === 'everyone' || (CONNECTIONS_MODE === 'listed' && plans.read?.view?.pilot === false));

/** The tabs a player has. */
export function hubTabOrderOf(plans) {
  if (CONNECTIONS_MODE !== 'off' && hasConnections(plans)) return CONNECTIONS_TAB_ORDER;
  return plans?.tab === true ? PLANS_TAB_ORDER : BOOK_TAB_ORDER;
}

/** The tab a layout opens on, from today's selection when it arrives. A pilot player who had picked nothing opens on Plans. */
export function openingTabOf(plans, selection) {
  const tab = bookTabOf(selection);
  return shownTabOf(plans, plans?.pilot === true && tab === BOOK_TABS.OVERVIEW ? PLANS_TAB : tab);
}

/**
 * The tab drawn for a tab asked for, by a door or picked before the player's tabs changed. With the five there is no Ideas: what it had for
 * finding ideas is on Plans. Without them (a read that took them away) there is no Plans and no Monitoring: the Overview.
 */
export function shownTabOf(plans, tab) {
  if (CONNECTIONS_MODE !== 'off' && tab === CONNECTIONS_TAB && !hasConnections(plans)) return shownTabOf(plans, PLANS_TAB);
  if (plans?.tab === true) return tab === BOOK_TABS.IDEAS ? PLANS_TAB : tab;
  return isPlansSection(tab) ? BOOK_TABS.OVERVIEW : tab;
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

/** The rows of the plans they follow, for Monitoring and the Overviews: once their plans were sent. One that ended keeps its row for some days. */
export const followedRowsOf = (view) => (plansLoaded(view) ? view.rows.filter((row) => row.kind === BOARD_HALVES.FOLLOWED) : []);

/** Is there a plan at all, to choose from or followed? */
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

/** The strip's states (hub/deployDisplay.js) that keep it on Plans, Monitoring and Connections: a deployment under way, or one with an answer to show. */
export const STRIP_STAYS = /* @__PURE__ */ Object.freeze(['submitting', 'verifying', 'finishing', 'confirmed', 'existing', 'failed', 'uncertain']);

/** The phone's Plans, Monitoring and Connections, in the page's words: the strip draws nothing in any other state. It stays mounted, so nothing of it resets. */
export function stripAsideCss() {
  return `[data-hub-strip]${STRIP_STAYS.map((state) => `:not([data-hub-strip="${state}"])`).join('')} { display: none !important; }`;
}
