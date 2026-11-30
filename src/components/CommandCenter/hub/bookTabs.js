// src/components/CommandCenter/hub/bookTabs.js
//
// The portfolio hub's slice 3 — THE BOOK LAYOUT'S TABS, pure (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md
// §2, §4 slice 3; Amendment A, docs/specs/20261127_COMMAND_CENTER_PORTFOLIO_HUB_SPEC_V1_AMENDMENT_A.md, PH-25 and PH-28). Used only
// when the layout decision (hub/hubLayout.js) is 'book':
//   - the four tabs, in the design's order and ids: Overview · Ideas · Setups · Partnership. Loadout is not a tab (PH-17);
//   - where the book layout opens. The decision arrives after today's hub has drawn (PH-9), so the player may already have picked
//     today's tab or area: Research becomes Ideas, Partnership stays, anything else (the Overview, the Loadout, the wide default
//     Equipped Archetype) becomes the Overview;
//   - the tab a desk row opens: Setups for the archetype's desk, Ideas for the agent's (spec §4 slice 3);
//   - the Idea book parts' layout from the hub's own composition and measured width (PH-28): the desktop composition draws the
//     parts' desktop table; the phone under 360 px draws their 320 layout (the parts' own edge, ideaBookCopy.js layoutOfWidth);
//     everything else their 390 layout. Nothing here measures: the width is the hub's own (hub/useHubWidth.js), handed in;
//   - the sheet the loadout opens in, now that it is no tab (PH-17): a key of its own beside hub/useHubSheets.js's, so that table
//     is untouched.
// Reads only its arguments. No clock, no I/O.

import { HUB_AREAS, HUB_COMPOSITIONS, PHONE_TABS } from './composition';

export const BOOK_TABS = /* @__PURE__ */ Object.freeze({ OVERVIEW: 'overview', IDEAS: 'ideas', SETUPS: 'setups', PARTNERSHIP: 'partnership' });
// Literals, not reads of BOOK_TABS: a property read at module level survives tree-shaking (portfolioHub.flagOffBundle.test.js).
// bookTabs.test.js pins the order to the ids above.
export const BOOK_TAB_ORDER = /* @__PURE__ */ Object.freeze(['overview', 'ideas', 'setups', 'partnership']);

/**
 * The book layout's first tab, from today's selection when the layout arrives: a phone tab id ('overview', 'research',
 * 'partnership', 'loadout'), a wide area (HUB_AREAS), or nothing.
 */
export function bookTabOf(selection) {
  if (selection === PHONE_TABS.RESEARCH || selection === HUB_AREAS.RESEARCH) return BOOK_TABS.IDEAS;
  if (selection === PHONE_TABS.PARTNERSHIP || selection === HUB_AREAS.PARTNERSHIP) return BOOK_TABS.PARTNERSHIP;
  return BOOK_TABS.OVERVIEW;
}

/** A desk row's tab: Setups for the archetype's desk, Ideas for the agent's. The desk ids are the view's (never shown). */
export function bookTabForDesk(desk) {
  return desk === BOOK_DESK_IDS.archetype ? BOOK_TABS.SETUPS : BOOK_TABS.IDEAS;
}

/** The parts' width edge for their 320 layout (ideaBookCopy.js layoutOfWidth: under 360 px). bookTabs.test.js pins the two equal. */
export const BOOK_PARTS_P320_BELOW = 360;

/** PH-28: the Idea book parts' layout ('p320' | 'p390' | 'desk') from the hub's composition and its measured width. */
export function bookPartsLayoutOf(composition, width) {
  if (composition === HUB_COMPOSITIONS.DESKTOP) return 'desk';
  if (composition === HUB_COMPOSITIONS.PHONE && typeof width === 'number' && width > 0 && width < BOOK_PARTS_P320_BELOW) return 'p320';
  return 'p390';
}

/**
 * The book layout's own sheets (hub/useHubSheets.js opens any key; both are HubSheets, which register themselves): the loadout's,
 * and on the phone the armory's. The armory's key is its own, not today's ARCHETYPE, so an armory open in one layout never reopens
 * in the other layout's home when the layout changes (review S3W-2, S3W-3): each layout closes the other's.
 */
export const BOOK_SHEETS = /* @__PURE__ */ Object.freeze({ LOADOUT: 'loadout', ARMORY: 'bookArmory', RESULT: 'bookResult', AGENT: 'bookAgent', ARCHETYPE: 'bookArchetype' });

/**
 * The Scouting Board's sheet key (hub/useHubSheets.js HUB_SHEETS.SCOUTING, which bookTabs.test.js pins equal): a literal, since this
 * module imports only ./composition.
 */
export const BOOK_SCOUTING_SHEET = 'scouting';

/**
 * Slice 4 (Amendment D PH-52): whether the sheet `kind` opening now opens OVER the Loadout sheet — the open sheet is the Loadout's and
 * the control that opens the new one sits inside an open sheet's overlay (`inside`: hub/useHubSheets.js reads it from the control). The
 * one exception is the Scouting Board (review S4W-1): its own Deploy is admitted only while it is the hub's one overlay (the deploy
 * provider's rule), and a deploy's ceremony must not run over the Loadout sheet (S3F-10), so it takes the Loadout's place as in slice 3.
 */
export function bookSheetOverLoadout(open, inside, kind) {
  return open === BOOK_SHEETS.LOADOUT && inside === true && kind !== BOOK_SCOUTING_SHEET;
}

/** Slice 4: whether the Loadout sheet is drawn — it is the open sheet, or the one a sheet opened over it goes back to (PH-52). */
export function bookLoadoutShown(sheet) {
  return sheet.sheet === BOOK_SHEETS.LOADOUT || sheet.entry?.back?.kind === BOOK_SHEETS.LOADOUT;
}

/** Slice 4: how many of the story selector's stories the agent's sheet lists under "Worth exploring" (the design's three). */
export const WORTH_EXPLORING_LIMIT = 3;

/**
 * The view's desk ids (keys, never shown): the agent's desk and the archetype's. The one table of them in the hub: the band's model, the
 * Setups panel, the band's sheets and bookTabForDesk above all take it (the cleanup after the flip; the Fable cumulative review's R-4).
 */
export const BOOK_DESK_IDS = /* @__PURE__ */ Object.freeze({ agent: 'shadow', archetype: 'archetype' });

/** Slice 4: a desk of the view by its id, or null (`view.desks[]`, the server's: `deskName`, `lane`, `passed`). */
export function bookDeskOf(view, deskId) {
  const desks = view && Array.isArray(view.desks) ? view.desks : [];
  return desks.find((d) => d && d.desk === deskId) ?? null;
}

/** Slice 4: the desks that considered drafts at their last part (`passed`), archetype first as the view orders them. */
export function bookConsideredDesks(view) {
  const desks = view && Array.isArray(view.desks) ? view.desks : [];
  return desks.filter((d) => d && d.passed && Array.isArray(d.passed.drafts) && d.passed.drafts.length > 0);
}

/**
 * The view's group states "In the portfolio" lists (api/_utils/practiceField/bookView.js): an idea entering at the next window, one held,
 * and one held and selling at the next window. Not an open slot (it holds none), and not one that settled today (`settled_today`): that
 * idea is under "Finished ideas" alone (the round before the flip; Amendment F PH-73, review CF-6). Literals, never shown.
 */
const PORTFOLIO_STATES = /* @__PURE__ */ Object.freeze(['entering', 'holding', 'selling']);

/** Slice 4: the groups "In the portfolio" lists — every slot holding or entering an idea (PH-73: held and entering ideas only). */
export function bookPortfolioGroups(view) {
  const groups = view && Array.isArray(view.groups) ? view.groups : [];
  return groups.filter((g) => g && PORTFOLIO_STATES.includes(g.state));
}

/** Slice 4: a finished idea of the view's history by its key (ideaBookCopy.js finishedKeyOf, handed in), or null. */
export function bookFinishedOf(view, key, keyOf) {
  const items = view && view.history && Array.isArray(view.history.items) ? view.history.items : [];
  return items.find((f) => keyOf(f) === key) ?? null;
}
