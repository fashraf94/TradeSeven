// src/components/CommandCenter/hub/hubState.js
//
// The Plans tab, session 1 — WHICH HUB A PLAYER GETS, once the form switch is on (the founder's rulings of 22 Dec 2026, which replace
// the 26 Nov spec's §0 and §3 and PH-9 for a pilot player). Three names, from two reads:
//
//   book    a player with an idea book: the book layout, as the layout decision (hub/hubLayout.js) already says
//   pilot   an invited player with no book, or an account on the server's own list with no book: the same tabbed shell, with every part
//           that reads a book in its empty version
//   today   everyone else: today's hub, unchanged
//
// `layout` is what the shell is handed, and it stays one of the layout decision's own two values: 'book' for a pilot player too. The
// 43 places that ask "is this the book layout?" choose the shell (header, grid, band shape, which sheets open), and need the same
// answer for both; `pilot` is the separate flag the content reads. A third layout value would have meant editing all 43.
//
// The state is `pilot` only on the server's own answers, and only once BOTH reads have given one: the book's with "none" (a 404, or no
// book), the plans' with the tab and the server's marker (also named `pilot`). With no book and the tab admitted, the state is `pilot`
// when that marker is `true` (an invited player) or `false` (an account on the server's own list; the founder's answer of 29 Dec 2026).
// An answer with no marker at all still makes nobody a pilot player. The plans' service reads a missing marker as `false` before it
// comes here (services/directionPlansService.js), so in the app that rests on the server, which always sends it
// (api/forge/shared-research.js readTabOp).
//
// So the state and the marker are two things: for an account on the server's own list with no book the state's `pilot` is true and the
// marker false. Whether a privacy note is asked goes by the server's answer, never by the state (hub/plansTabs.js noticeStateOf): an
// account on that list is sent no note, and so is asked for none.
//
// A book read that failed is not "none": "Nothing has been bought" cannot be said without an answer. Until both reads have answered, a
// player with no book sees today's hub, so on opening the page changes at most once (`undecided`: "none" is known, and the plans' read
// is still out).
// "None" then stands for as long as the app stays loaded (`hadNoBook`): a hub opened again is the pilot player's from the start, and a
// book read that fails then does not take it away, as a failed refresh takes nothing away (PH-23). A book, when one comes, always wins.
//
// Pure: it reads only its arguments and the layout decision's switch.

import { HUB_LAYOUTS, hubLayoutOf } from './hubLayout';

export const HUB_STATES = /* @__PURE__ */ Object.freeze({ BOOK: 'book', PILOT: 'pilot', TODAY: 'today' });

/** What the book's read says: no book (true: a 404, or none yet), a book (false), or not known (null: out, or failed). */
export function noBookOf(book) {
  if (book?.status === 'off') return true;
  return book?.status === 'ready' ? (book.book ?? null) === null : null;
}

/**
 * @param {{ status: string, book: object|null }|null} p.book    the idea book's read (PracticeField/useIdeaBook.js)
 * @param {{ status: string, view: object|null }|null} p.plans   the Plans tab's read (src/hooks/useHubPlans.js)
 * @param {boolean} p.hadNoBook   this owner's book read last answered "none", since the app was loaded
 * @returns {{ state: 'book'|'pilot'|'today', layout: 'book'|'today', pilot: boolean, plansTab: boolean, undecided: boolean }}
 */
export function hubStateOf({ book = null, plans = null, hadNoBook = false } = {}) {
  const admitted = plans?.status === 'ready' && plans.view?.plansTab === true;
  if (hubLayoutOf({ read: book }) === HUB_LAYOUTS.BOOK) {
    return { state: HUB_STATES.BOOK, layout: HUB_LAYOUTS.BOOK, pilot: false, plansTab: admitted, undecided: false };
  }
  const noBook = noBookOf(book) ?? hadNoBook;
  if (noBook && admitted && typeof plans.view.pilot === 'boolean') {
    return { state: HUB_STATES.PILOT, layout: HUB_LAYOUTS.BOOK, pilot: true, plansTab: true, undecided: false };
  }
  const plansOut = plans?.status === 'loading' || plans?.status === 'idle';
  return { state: HUB_STATES.TODAY, layout: HUB_LAYOUTS.TODAY, pilot: false, plansTab: false, undecided: noBook && plansOut };
}
