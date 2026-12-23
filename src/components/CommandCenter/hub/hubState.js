// src/components/CommandCenter/hub/hubState.js
//
// The Plans tab, session 1 — WHICH HUB A PLAYER GETS, once the form switch is on (the founder's rulings of 22 Dec 2026, which replace
// the 26 Nov spec's §0 and §3 and PH-9 for a pilot player). Three names, from two reads:
//
//   book    a player with an idea book: the book layout, as the layout decision (hub/hubLayout.js) already says
//   pilot   an invited player with no book: the same tabbed shell, with every part that reads a book in its empty version
//   today   everyone else: today's hub, unchanged
//
// `layout` is what the shell is handed, and it stays one of the layout decision's own two values: 'book' for a pilot player too. The
// 43 places that ask "is this the book layout?" choose the shell (header, grid, band shape, which sheets open), and need the same
// answer for both; `pilot` is the separate marker the content reads. A third layout value would have meant editing all 43.
//
// A pilot player is only ever told so by the server, and only once BOTH reads have answered: the book's with "none" (a 404, or no
// book), the plans' with `pilot: true`. A book read that failed is not "none": "Nothing has been bought" cannot be said without an
// answer. While one of them is still out the player sees today's hub, so the page changes once (`undecided` says it still may).
//
// Pure: it reads only its arguments and the layout decision's switch.

import { HUB_LAYOUTS, hubLayoutOf } from './hubLayout';

export const HUB_STATES = /* @__PURE__ */ Object.freeze({ BOOK: 'book', PILOT: 'pilot', TODAY: 'today' });

/**
 * @param {{ status: string, book: object|null }|null} p.book    the idea book's read (PracticeField/useIdeaBook.js)
 * @param {{ status: string, view: object|null }|null} p.plans   the Plans tab's read (src/hooks/useHubPlans.js)
 * @returns {{ state: 'book'|'pilot'|'today', layout: 'book'|'today', pilot: boolean, plansTab: boolean, undecided: boolean }}
 */
export function hubStateOf({ book = null, plans = null } = {}) {
  const admitted = plans?.status === 'ready' && plans.view?.plansTab === true;
  if (hubLayoutOf({ read: book }) === HUB_LAYOUTS.BOOK) {
    return { state: HUB_STATES.BOOK, layout: HUB_LAYOUTS.BOOK, pilot: false, plansTab: admitted, undecided: false };
  }
  const noBook = book?.status === 'off' || (book?.status === 'ready' && (book.book ?? null) === null);
  if (noBook && admitted && plans.view.pilot === true) {
    return { state: HUB_STATES.PILOT, layout: HUB_LAYOUTS.BOOK, pilot: true, plansTab: true, undecided: false };
  }
  const plansOut = plans?.status === 'loading' || plans?.status === 'idle';
  return { state: HUB_STATES.TODAY, layout: HUB_LAYOUTS.TODAY, pilot: false, plansTab: false, undecided: noBook && plansOut };
}
