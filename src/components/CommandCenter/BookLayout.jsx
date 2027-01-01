// src/components/CommandCenter/BookLayout.jsx
//
// The portfolio hub's slice 3 — THE BOOK LAYOUT'S TABS, PANELS AND LOADOUT SHEET (spec
// docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md §2, §4 slice 3, PH-17, PH-19; Amendment A,
// docs/specs/20261127_COMMAND_CENTER_PORTFOLIO_HUB_SPEC_V1_AMENDMENT_A.md, PH-25 to PH-28). Rendered only when the connected shell's
// book scope (HubBookScope.jsx) decides 'book' — each site in CommandCenterHub.jsx is a literal ternary on the switch, so with it
// off none of this is reached. Slice 2: the two-agent band (today's stage, ShadowStage.jsx and BookBand.jsx) sits above the four tabs.
//
//   - BookTabRow: Overview · Ideas · Setups · Partnership (hub/bookTabs.js). Today's tab row's behaviour (PhoneTabs.jsx): one tab
//     stop, the arrow keys (and Home, End) move the selection and the focus together, a modified arrow belongs to the browser. On
//     the phone it sticks to the top of the hub's scroll pane, as today's does; on the wide compositions it takes the place of the
//     three-area list (ShadowStage.jsx draws none in this layout) as a row under the hero.
//   - BookPanel: the Overview (sections/BookOverview.jsx); Ideas, slice 4's Ideas tab (sections/BookIdeas.jsx); Setups, the archetype
//     desk's own panel (sections/BookSetups.jsx, slice 5: its idea, its note and what it considered, PH-7); Partnership, slice 4's (today's
//     Partnership panel, then History). Slice 3 drew stand-ins for the three (PH-25).
//   - BookPhoneBody / BookWidePanel: the tab row and the panel, holding the tab, which opens on what today's selection becomes
//     (hub/bookTabs.js bookTabOf). A tab change cancels an uncommitted hold, as today's tab and area changes do (spec V1.2 §5.5); a
//     desk row's tab change moves focus to the new tab, since the row goes away with its panel (review S3W-1).
//     The wide compositions keep today's grid and tree (CommandCenterHub.jsx): BookWidePanel sits in today's panel slot, and
//     bookWideGrid places the hero, then the tabs and their panel, and Deploy alone in the side column (the stacked composition puts
//     Deploy above the panel, as today's does). So the hero and the Deploy card never remount as the layout arrives (review S3W-6).
//   - BookLoadoutSheet: the Loadout is no tab (PH-17), so it opens as a sheet, from the strip's status button on the phone and the
//     Deploy card's loadout line on the wide compositions: today's Loadout area, whole (the phone's Deploy card first, as its Loadout
//     tab drew it). A HubSheet: it registers itself with the hub's overlay stack and returns focus to its opener. A sheet opened
//     from inside it (the armory, the record, the book, the traits, the Scouting Board) takes the hub's one sheet slot, as any
//     sheet opened from a sheet does (hub/useHubSheets.js), and gives focus back to what opened the Loadout.
//   - The phone armory gets its sheet here too (Armory.jsx PhoneArmorySheet): the hero's box no longer hosts it in this layout.
// Slice 4 (spec §4 slice 4; Amendment D PH-50 to PH-52): the Ideas tab (sections/BookIdeas.jsx) and the Partnership tab (the built
// panel, then the Idea book's History) replace slice 3's stand-ins; the result sheet, the agent's sheet and the archetype's sheet
// (BookSheets.jsx) open from a Finished or History row and from the band's two halves, and are drawn here, beside the tab they can
// change. The Setups arm is slice 5's (sections/BookSetups.jsx); the archetype's sheet's "Open Setups" lands on it.
// The Plans tab, session 1 (the founder's rulings of 22 Dec 2026): with the form switch on, a player the server admits has five tabs, and a
// pilot player, who has no book, gets this same layout with every panel and sheet that reads a book in its empty version
// (sections/PilotSections.jsx). The five are the founder's order of Dec 28, 2026 (hub/plansTabs.js): Monitoring, the plans they follow, stands
// where Ideas does in the four, and Plans after it. What Ideas has for finding an idea is under the board on Plans (sections/BookIdeas.jsx
// BookFinding), and every door to Ideas leads there. Each change is a literal ternary on that switch, at the place it is used, so with it off
// each folds to the code as it was.
// Connections (the plan thread's page of Dec 30, 2026): of the players with the five, the ones its switch names have a sixth between Plans and Setups
// (hub/plansTabs.js hasConnections), with a panel of its own (sections/ConnectionsTab.jsx). Six names do not fit a phone, so their row slides
// (hub/slidingRow.js). Each place asks that switch's literal too, so with it off none of this ships.
// No effect, timer, listener or observer (commandCenterHub.mount.guard.test.js scans this file).

import React, { use, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { motionToken } from '../../theme/motion';
import { BOOK_SHEETS, BOOK_TAB_ORDER, BOOK_TABS, bookFinishedOf, bookLoadoutShown, bookPartsLayoutOf, bookTabForDesk, bookTabOf } from './hub/bookTabs';
import { bandAgentNameFor } from './hub/bandModel';
import { DISPLAY_ACTIONS } from './hub/deployDisplay';
import { finishedKeyOf } from '../PracticeField/ideaBookCopy';
import { HUB_AREAS, HUB_COMPOSITIONS, rovingIndex } from './hub/composition';
import { HubBookReadContext, HubPlansContext } from './hub/hubBookRead';
import { HUB_LAYOUTS } from './hub/hubLayout';
import { PORTFOLIO_HUB_COPY as BOOK } from './hub/hubCopy';
import { C, HAIR } from './hub/hubStyle';
import { PerGameLoadoutContext } from './hub/perGameLoadoutContext';
import { CONNECTIONS_TAB, MONITORING_TAB, PLANS_TAB, hasConnections, hubTabOrderOf, isPlansSection, openingTabOf, plansCountOf, shownTabOf } from './hub/plansTabs';
import { bringOpenTab, slidingRowStyle, slidingTabStyle } from './hub/slidingRow';
import { PER_GAME_LOADOUT_ENABLED } from '../../config/perGameLoadoutFlags';
import { AGENT_FORM_ARMORY_ENABLED } from '../../config/agentFormFlags';
import { CONNECTIONS_MODE } from '../../config/connectionsFlags';
import { SHARED_RESEARCH_FORM_MODE } from '../../config/sharedResearchFlags';
import HubSheet from './HubSheet';
import { Label } from './HubParts';
import { AreaBody } from './panels/AreaPanel';
import { PhoneDeployCard } from './sections/DeploySection';
import BookOverview from './sections/BookOverview';
import BookIdeas, { BookFinding, BookHistory } from './sections/BookIdeas';
import BookSetups from './sections/BookSetups';
import ConnectionsPanel, { oneTap } from './sections/ConnectionsTab';
import { BookAgentSheet, BookArchetypeSheet, BookResultSheet } from './BookSheets';
import { PilotAgentSheet, PilotArchetypeSheet } from './sections/PilotSections';
import PlansPanel, { SectionName } from './sections/PlansTab';
import { PhoneArmorySheet } from './Armory';

/**
 * The Deploy card's loadout line (LoadoutCards.jsx DeployLoadoutLine), the wide compositions' opener of the loadout's sheet. The line
 * calls its opener with no event, so the hub names its button for the sheet to give focus back to (Safari never focuses a click).
 */
export const DEPLOY_LOADOUT_OPENER = '[data-hub-slot="deploy"] [data-loadout-deploy-next]';

/** The read's settled answers (PracticeField/useIdeaBook.js): it has answered, with a book or without. 'idle' and 'loading' have not. */
const SETTLED = /* @__PURE__ */ Object.freeze(['ready', 'off', 'error']);

/**
 * Slice 4 (Amendment B PH-30): the League door's loadout intent, carried by the book scope (HubBookScope.jsx `loadoutCarry`) until the
 * read settles, then settled ONCE. Called by each shell while it renders — the hub's render-time pattern: its own sheet state, set in
 * its own render — and only once the shell's root is in the page, so the sheet's opener (and its focus fallback) is the hub's root:
 *   - the read answered with a book: the book layout's loadout sheet opens, once (unless another sheet is open);
 *   - it answered without one (no book, not admitted, a failed first read): today's Loadout tab or area already holds the intent.
 * Either way the intent is spent; a later read that brings a book opens nothing.
 */
export function settleLoadoutEntry(scope, sheet, root) {
  const carry = scope?.loadoutCarry;
  if (!carry || carry.pending !== true || !root || !SETTLED.includes(scope.read?.status)) return;
  // The Plans tab: with no book, a pilot player's own layout may still be on its way; the intent waits for the one change.
  if (SHARED_RESEARCH_FORM_MODE === 'allowlist' && scope.undecided === true) return;
  carry.pending = false;
  if (scope.layout === HUB_LAYOUTS.BOOK && sheet.sheet === null) sheet.open(BOOK_SHEETS.LOADOUT)({ currentTarget: root });
}

/**
 * Slice 4 (review S4W-2, S4W-3, S4R-1; the HU-4 / S3W-2 rule: no sheet opens without a tap): whether the open sheet belongs to the book
 * layout and has lapsed — the layout is not the book's (a read that took the book away) and the sheet is one of the layout's own, or one
 * opened over its Loadout sheet (PH-52: its entry names the Loadout to go `back` to, whatever its own key); or it is a finished idea's
 * result whose idea the view no longer holds. Each shell closes it while it renders (a sheet over the Loadout closes back onto the
 * Loadout, which then lapses in the next render), so none reopens on its own when the book or the idea comes back.
 */
export function bookSheetLapsed(scope, sheet) {
  const book = scope?.layout === HUB_LAYOUTS.BOOK;
  if (!book && sheet.entry?.back) return true;
  const kind = sheet.sheet;
  if (!Object.values(BOOK_SHEETS).includes(kind)) return false;
  if (!book) return true;
  return kind === BOOK_SHEETS.RESULT && !bookFinishedOf(scope.read?.book ?? null, sheet.entry?.key ?? null, finishedKeyOf);
}

export const bookTabId = (idBase, tab) => `${idBase}-book-tab-${tab}`;
export const bookPanelId = (idBase) => `${idBase}-book-panel`;

/**
 * Each tab's underline, the design's (ccp6-screens.jsx TabRow3): the Overview and Partnership ink, Ideas teal, Setups gold. A function,
 * not a module-level table: a table reading the style's values would be a top-level statement the switch-off build keeps.
 */
function barOf(tab) {
  if (tab === BOOK_TABS.IDEAS) return C.teal;
  if (tab === BOOK_TABS.SETUPS) return C.gold;
  return C.ink;
}

/** The five's: Monitoring has the teal Ideas has, and Plans the colors of both agents. So has Connections, the sixth, which leads there. */
function barOfFive(tab) {
  if (CONNECTIONS_MODE !== 'off' && tab === CONNECTIONS_TAB) return barOfFive(PLANS_TAB);
  if (tab === PLANS_TAB) return `linear-gradient(90deg, ${C.teal}, ${C.gold})`;
  return tab === MONITORING_TAB ? C.teal : barOf(tab);
}

export function BookTabRow({ idBase, tab, onSelect, phone = false, compact = false }) {
  const refs = useRef([]);
  // The Plans tab: read only by the switch's own arms below, so with it off this line goes with them.
  const plans = SHARED_RESEARCH_FORM_MODE === 'allowlist' ? use(HubPlansContext) : null;
  const slides = SHARED_RESEARCH_FORM_MODE === 'allowlist' && CONNECTIONS_MODE !== 'off' ? hasConnections(plans) : false;
  const brought = useRef(null);
  const onKeyDown = (event) => {
    // A modified arrow belongs to the browser (Alt+Left is Back): today's rule (S1 review L3-9).
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const next = rovingIndex(event.key, (SHARED_RESEARCH_FORM_MODE === 'allowlist' ? hubTabOrderOf(plans) : BOOK_TAB_ORDER).indexOf(tab), (SHARED_RESEARCH_FORM_MODE === 'allowlist' ? hubTabOrderOf(plans) : BOOK_TAB_ORDER).length);
    if (next == null) return;
    event.preventDefault();
    onSelect((SHARED_RESEARCH_FORM_MODE === 'allowlist' ? hubTabOrderOf(plans) : BOOK_TAB_ORDER)[next]);
    refs.current[next]?.focus();
  };
  return (
    <div
      ref={slides ? (row) => bringOpenTab(row, brought) : undefined}
      role="tablist"
      aria-label={BOOK.tabs.listLabel}
      onKeyDown={onKeyDown}
      data-hub-book-tabs={phone ? 'phone' : 'wide'}
      style={slides ? slidingRowStyle(phone) : phone
        ? { position: 'sticky', top: 0, zIndex: 3, display: 'grid', gridTemplateColumns: SHARED_RESEARCH_FORM_MODE === 'allowlist' && plans?.tab ? 'repeat(5, minmax(0, auto))' : 'repeat(4, minmax(0, 1fr))', padding: '4px 10px 0', background: C.bg, borderBottom: `1px solid ${HAIR}` }
        : SHARED_RESEARCH_FORM_MODE === 'allowlist' && plans?.tab && compact
          // The tablet's narrowest panel column is 332 px (a 700 px hub): there the five share what their names leave, as on the phone.
          ? { display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, auto))', gap: 2, containerType: 'inline-size', borderBottom: `1px solid ${HAIR}`, minWidth: 0 }
          : { display: 'flex', gap: 4, borderBottom: `1px solid ${HAIR}`, minWidth: 0 }}
    >
      {(SHARED_RESEARCH_FORM_MODE === 'allowlist' ? hubTabOrderOf(plans) : BOOK_TAB_ORDER).map((key, i) => {
        const on = tab === key;
        return (
          <button
            key={key}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="tab"
            id={bookTabId(idBase, key)}
            aria-selected={on}
            aria-controls={bookPanelId(idBase)}
            tabIndex={on ? 0 : -1}
            data-hub-book-tab={key}
            data-hub-inset-focus={slides ? '' : undefined}
            onClick={() => onSelect(key)}
            style={{
              appearance: 'none', font: 'inherit', background: 'transparent', border: 'none', cursor: 'pointer', position: 'relative',
              // The tablet's narrowest panel column is 332 px (a 700 px hub): 12 px a side keeps the four in it (review S3W-5).
              minHeight: phone ? 46 : 44, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: phone ? 0 : compact ? SHARED_RESEARCH_FORM_MODE === 'allowlist' && plans?.tab ? 0 : '0 12px' : '0 16px',
              color: on ? C.ink : C.ink2, whiteSpace: 'nowrap', borderRadius: 8, ...(slides ? slidingTabStyle(phone, compact) : null),
            }}
          >
            {SHARED_RESEARCH_FORM_MODE === 'allowlist' && plans?.tab ? <SectionName id={key} phone={phone} compact={compact} count={plansCountOf(plans)} slides={slides} /> : <Label size={phone ? 12.5 : 14} weight={600}>{BOOK.tabs[key]}</Label>}
            {on && <span aria-hidden="true" style={{ position: 'absolute', left: phone ? 6 : 8, right: phone ? 6 : 8, bottom: 0, height: 3, borderRadius: 2, background: SHARED_RESEARCH_FORM_MODE === 'allowlist' && plans?.tab ? barOfFive(key) : barOf(key) }} />}
          </button>
        );
      })}
    </div>
  );
}

/**
 * A tab change from inside the panel (a desk row): the row goes away with the panel it sits in, so focus moves to the newly
 * selected tab, which stays mounted (review S3W-1). In the handler, not an effect: the hub holds none. On the phone the tab row is
 * sticky inside the pane's scroll padding, where a focus would scroll the pane, so it moves no scroll there (`preventScroll`).
 */
function focusing(select, idBase, preventScroll = false) {
  return (next) => {
    select(next);
    document.getElementById(bookTabId(idBase, next))?.focus({ preventScroll });
  };
}

/**
 * A press on the Idea book's parts, in the hub (review S3F-4; Amendment B PH-33, R12). The parts turn off the browser's tap
 * highlight and press with the screen's own style (ideaBookStyle.js IB_CSS), which moves and so is not loaded here: in the hub a
 * press showed nothing. This shows it at once — the token's scrim laid over the row's own background while it is pressed, with no
 * motion of any kind — for the parts' tappable rows in the Overview and the Setups body only. Today the Overview's desk rows, slot
 * headers and name rows are its rows; the Setups panel (slice 5, sections/BookSetups.jsx) draws no tappable row, so its scope waits.
 * The round before the flip (the Fable cumulative review's CF-5): the Idea book's History too (sections/BookIdeas.jsx BookHistory,
 * `data-hub-book-history`), so the Finished rows on Ideas and Partnership press like the Overview's.
 * Its own element beside the panel, never the hub's shared style (HUB_SCOPED_CSS): a plain string, so with the switch off nothing of
 * it ships.
 */
const BOOK_PRESS_CSS = '[data-hub-book-overview] .ib-tap:active, [data-hub-book-setups] .ib-tap:active, [data-hub-book-history] .ib-tap:active { background-image: linear-gradient(rgba(var(--ft-scrim-rgb), 0.08), rgba(var(--ft-scrim-rgb), 0.08)) !important; }';

/**
 * Slice 4 (PH-6): the Partnership tab — the Idea book's History (every finished idea is an idea, so this is History with the Ideas
 * filter; the record's counts wait for the view). A row opens the result sheet.
 * The round before the flip (Amendment F PH-64; the Fable cumulative review's CF-7, slice 4 R-8): for a book owner the tab draws no
 * reserved line ("Partnership isn't part of this release…", today's panel without a Huddle record) and no visible "History": the Idea
 * book's own "Finished ideas" is its only visible heading, and the section keeps "History" as its spoken name. So today's Partnership
 * panel is not drawn here at all, the Huddle's game plan included (its "Game plan" and "Recent plans" are headings too); today's plan
 * stays one tap away on the Huddle chip by the band. The round's report asks the founder whether "Recent plans" should come back.
 */
function PartnershipBody({ view, onOpenResult }) {
  return (
    <div data-hub-book-partnership="" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <section aria-label={BOOK.partnership.history} data-hub-book-partnership-section="history">
        <BookHistory view={view} onOpenResult={onOpenResult} />
      </section>
    </div>
  );
}

export function BookPanel({ idBase, tab, view, layout, sections, actions, onSelectTab, onOpenResult, onOpenExplore, reducedMotion, width = null }) {
  // Read only by the switch's own arm below, for a desk row's door: it names the tab it leads to, whose name in the row then takes the focus.
  const plans = SHARED_RESEARCH_FORM_MODE === 'allowlist' ? use(HubPlansContext) : null;
  return (
    <>
      <style data-hub-book-press="">{BOOK_PRESS_CSS}</style>
      {/* tabIndex 0, as today's panels: Tab reaches the content even when it holds no enabled control (S1 review L3-4). */}
      <div role="tabpanel" tabIndex={0} id={bookPanelId(idBase)} aria-labelledby={bookTabId(idBase, tab)} data-hub-book-panel={tab}>
        <motion.div key={tab} initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={motionToken('smooth', { reducedMotion })}>
          {tab === BOOK_TABS.OVERVIEW ? (
            <BookOverview view={view} layout={layout} sections={sections} actions={SHARED_RESEARCH_FORM_MODE === 'allowlist' ? { ...actions, openMonitoring: () => onSelectTab(MONITORING_TAB) } : actions} onDesk={(desk) => onSelectTab(SHARED_RESEARCH_FORM_MODE === 'allowlist' ? shownTabOf(plans, bookTabForDesk(desk)) : bookTabForDesk(desk))} width={width} />
          ) : tab === BOOK_TABS.IDEAS ? (
            <BookIdeas view={view} door={sections.researchDoor ?? null} onWork={actions.openResearch} onExplore={onOpenExplore} onContinue={actions.continueResearch} onRetryDoor={actions.retryResearchDoor} onOpenResult={onOpenResult} />
          ) : tab === BOOK_TABS.SETUPS ? (
            <BookSetups view={view} layout={layout} />
          ) : (
            <PartnershipBody view={view} onOpenResult={onOpenResult} />
          )}
        </motion.div>
      </div>
    </>
  );
}

/**
 * Slice 4 (the Fable review's S3F-10): the phone sheet's Deploy card can start a Retry while the sheet is open, and the deploy's ceremony
 * then covers the sheet, which is still there when it closes (CommandCenterHub.bookCeremony.jsdom.test.jsx). So a Retry closes the
 * Loadout sheet as it starts, as the strip's Retry closes the armory (CommandCenterHub.jsx). Every other action is the card's own.
 */
function retryClosing(onAction, onClose) {
  if (typeof onAction !== 'function') return onAction;
  return (kind) => {
    if (kind === DISPLAY_ACTIONS.RETRY) onClose();
    onAction(kind);
  };
}

/**
 * Amendment K PH-113: the hub's sections with the Loadout's identity row named by PH-107's rule (hub/bandModel.js bandAgentNameFor): the
 * view's `agent.name`, then the hub's own agent's (the name the row holds), each by the band's rule; with neither, null, so the row draws
 * its own fallback in its own case (panels/LoadoutPanel.jsx, "Your agent"). Only the name changes, and only for the book layout's sheet:
 * today's Loadout tab and area (no book) draw the panel from the hub's sections as they are. A loadout with no identity (still loading,
 * none, failed) is handed on as it is.
 */
function namedLoadoutSections(sections, book) {
  const identity = sections.loadout?.identity ?? null;
  if (!identity) return sections;
  return { ...sections, loadout: { ...sections.loadout, identity: { ...identity, name: bandAgentNameFor(book, identity.name) } } };
}

/**
 * The loadout's sheet (PH-17): today's Loadout area, whole. The phone's Deploy card first, as its Loadout tab drew it. Slice 4 (PH-52):
 * a sheet opened from a control inside it opens over it, and it stays, so that sheet's close lands back on that control. Amendment K
 * PH-113: its identity row names the agent by PH-107's rule.
 */
export function BookLoadoutSheet({ phone = false, sections, actions, lists, onClose, opener, fallbackFocus, reducedMotion }) {
  const body = (
    <>
      {phone ? (
        <div style={{ marginBottom: 16 }}>
          <PhoneDeployCard deploy={sections.deploy} onAction={retryClosing(actions.deployAction, onClose)} onOpenBoard={actions.openBoard} idea={sections.deployingWith ?? null} reconfirm={actions.reconfirmHuddle ? { onReconfirm: actions.reconfirmHuddle } : null} />
        </div>
      ) : null}
      <AreaBody area={HUB_AREAS.ARCHETYPE} sections={namedLoadoutSections(sections, use(HubBookReadContext)?.read?.book ?? null)} actions={actions} />
    </>
  );
  return (
    <HubSheet title={BOOK.loadoutSheet} phone={phone} width={760} onClose={onClose} opener={opener} fallbackFocus={fallbackFocus} reducedMotion={reducedMotion}>
      <div data-hub-book-loadout={phone ? 'phone' : 'wide'}>
        {PER_GAME_LOADOUT_ENABLED && AGENT_FORM_ARMORY_ENABLED ? (
          // Build A2: the loadout cards take the shell's committed lists through the scope's context, as today's panel does.
          <PerGameLoadoutContext.Provider value={{ ...use(PerGameLoadoutContext), lists }}>{body}</PerGameLoadoutContext.Provider>
        ) : body}
      </div>
    </HubSheet>
  );
}

/**
 * Slice 4: a Finished or History row's tap opens the result sheet on that idea's key, giving focus back to the row (handed in: the
 * rows call their opener with no event).
 */
function resultOpener(sheet) {
  return (key, row) => sheet.open(BOOK_SHEETS.RESULT, { key })({ currentTarget: row });
}

/**
 * Slice 4: the three sheets this slice adds, drawn by both bodies beside the tab they can change. The agent's and the archetype's doors
 * close their sheet and select their tab; focus goes back to the band's half, as every sheet's close gives it to its opener. A result
 * whose idea the view no longer holds draws nothing.
 */
function BookSheetsOf({ phone = false, view, sheet, sections, actions, stories, onCloseSheet, select, reducedMotion }) {
  const door = (next) => () => { onCloseSheet(); select(next); };
  const common = { phone, onClose: onCloseSheet, opener: sheet.opener, fallbackFocus: sheet.fallback, reducedMotion };
  const finished = sheet.sheet === BOOK_SHEETS.RESULT ? bookFinishedOf(view, sheet.entry?.key ?? null, finishedKeyOf) : null;
  return (
    <>
      {finished ? <BookResultSheet f={finished} {...common} /> : null}
      {sheet.sheet === BOOK_SHEETS.AGENT ? SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.pilot ? (
        <PilotAgentSheet sections={sections} actions={actions} onOpenPlans={door(PLANS_TAB)} {...common} />
      ) : (
        <BookAgentSheet sections={sections} actions={actions} stories={stories} onWork={actions.openResearch} onOpenIdeas={door(SHARED_RESEARCH_FORM_MODE === 'allowlist' ? shownTabOf(use(HubPlansContext), BOOK_TABS.IDEAS) : BOOK_TABS.IDEAS)} {...common} />
      ) : null}
      {sheet.sheet === BOOK_SHEETS.ARCHETYPE ? SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.pilot ? <PilotArchetypeSheet {...common} /> : <BookArchetypeSheet onOpenSetups={door(BOOK_TABS.SETUPS)} {...common} /> : null}
    </>
  );
}

/** What a book player's Ideas has for finding an idea, for under the board on Plans. */
const findingOf = ({ view, sections, actions, onOpenExplore }) => <BookFinding view={view} door={sections.researchDoor ?? null} onWork={actions.openResearch} onExplore={onOpenExplore} onContinue={actions.continueResearch} onRetryDoor={actions.retryResearchDoor} />;

/**
 * The phone: the tab row (sticky) and the panel, where today's tab row and panel were; and the sheets this layout adds — the loadout's
 * and the armory's (slice 3), the result, the agent's and the archetype's (slice 4). `initialTab` is today's tab when the layout arrives;
 * `stories` the research door's stories (null outside admission); `onOpenExplore` the Explore door's action, when Explore is open.
 */
export function BookPhoneBody({ idBase, initialTab, width, sections, actions, agent, lists, sheet, onCloseSheet, onTabChange, stories = null, onOpenExplore, reducedMotion }) {
  const scope = use(HubBookReadContext);
  const plans = SHARED_RESEARCH_FORM_MODE === 'allowlist' ? use(HubPlansContext) : null;
  const [tab, setTab] = useState(() => (SHARED_RESEARCH_FORM_MODE === 'allowlist' ? openingTabOf(plans, initialTab) : bookTabOf(initialTab)));
  const select = (next) => { onTabChange?.(); setTab(next); };
  const view = scope.read.book;
  return (
    <>
      <BookTabRow idBase={idBase} tab={SHARED_RESEARCH_FORM_MODE === 'allowlist' ? shownTabOf(plans, tab) : tab} onSelect={select} phone />
      <div onClickCapture={SHARED_RESEARCH_FORM_MODE === 'allowlist' && CONNECTIONS_MODE !== 'off' ? oneTap : undefined} style={{ padding: '14px 14px 24px' }}>
        {SHARED_RESEARCH_FORM_MODE === 'allowlist' && CONNECTIONS_MODE !== 'off' && shownTabOf(plans, tab) === CONNECTIONS_TAB ? (
          <ConnectionsPanel phone plans={plans} panelId={bookPanelId(idBase)} tabId={bookTabId(idBase, CONNECTIONS_TAB)} onSelectTab={focusing(select, idBase, true)} reducedMotion={reducedMotion} />
        ) : SHARED_RESEARCH_FORM_MODE === 'allowlist' && (plans?.pilot || isPlansSection(shownTabOf(plans, tab))) ? (
          <PlansPanel phone tab={shownTabOf(plans, tab)} panelId={bookPanelId(idBase)} tabId={bookTabId(idBase, shownTabOf(plans, tab))} finding={plans.pilot ? null : findingOf({ view, sections, actions, onOpenExplore })} sections={sections} actions={actions} sheet={sheet} onCloseSheet={onCloseSheet} onSelectTab={focusing(select, idBase, true)} reducedMotion={reducedMotion} width={width} />
        ) : (
          <BookPanel idBase={idBase} tab={SHARED_RESEARCH_FORM_MODE === 'allowlist' ? shownTabOf(plans, tab) : tab} view={view} layout={bookPartsLayoutOf(HUB_COMPOSITIONS.PHONE, width)} sections={sections} actions={actions} onSelectTab={focusing(select, idBase, true)} onOpenResult={resultOpener(sheet)} onOpenExplore={onOpenExplore} reducedMotion={reducedMotion} width={width} />
        )}
      </div>
      <BookSheetsOf phone view={view} sheet={sheet} sections={sections} actions={actions} stories={stories} onCloseSheet={onCloseSheet} select={select} reducedMotion={reducedMotion} />
      {bookLoadoutShown(sheet) ? (
        <BookLoadoutSheet
          phone
          sections={sections}
          // The phone armory opens on the book layout's own key (hub/bookTabs.js BOOK_SHEETS.ARMORY), where today's opens ARCHETYPE.
          actions={{ ...actions, changeArchetype: typeof actions.changeArchetype === 'function' ? sheet.open(BOOK_SHEETS.ARMORY) : undefined }}
          lists={lists}
          onClose={onCloseSheet}
          opener={sheet.opener}
          fallbackFocus={sheet.fallback}
          reducedMotion={reducedMotion}
        />
      ) : null}
      <PhoneArmorySheet open={sheet.sheet === BOOK_SHEETS.ARMORY} agent={agent} onClose={onCloseSheet} opener={sheet.opener} fallbackFocus={sheet.fallback} reducedMotion={reducedMotion} width={width} />
    </>
  );
}

/**
 * The wide compositions' grid in this layout, in the shape of today's (CommandCenterHub.jsx wideGrid), whose tree it keeps: the band
 * (today's stage) and the Deploy card stay where they are, so neither remounts when the layout arrives (review S3W-6). Desktop
 * (Amendment C PH-35, review S3F-6): the band across the hub's full width, then [the tabs and their panel | Deploy], the design's
 * Desktop6 (an 18 px step under the band, 28 px between the panel and the 360 px card). Tablet: the same, in today's tablet columns.
 * Stacked (PH-36): the band, Deploy, then the tabs and their panel. The side column holds Deploy alone: Games, Activity and the brief
 * are the Overview's, under its table.
 */
export function bookWideGrid(composition) {
  const side = { gridArea: 'side', display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 };
  if (composition === HUB_COMPOSITIONS.DESKTOP) {
    return {
      body: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 360px', columnGap: 28, rowGap: 18, alignItems: 'start', gridTemplateAreas: '"stage stage" "panel side"' },
      main: { display: 'contents' },
      side,
      sideOrder: [DEPLOY_SLOT],
    };
  }
  if (composition === HUB_COMPOSITIONS.TABLET) {
    return {
      body: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: 20, alignItems: 'start', gridTemplateAreas: '"stage stage" "panel side"' },
      main: { display: 'contents' },
      side,
      sideOrder: [DEPLOY_SLOT],
    };
  }
  return {
    body: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 20, alignItems: 'start', gridTemplateAreas: '"stage" "deploy" "panel"' },
    main: { display: 'contents' },
    side: { display: 'contents' },
    sideOrder: [DEPLOY_SLOT],
  };
}

/** Today's side part the book layout keeps (CommandCenterHub.jsx's `side` keys). */
const DEPLOY_SLOT = 'deploy';

/**
 * The wide compositions' tabs and their panel, in today's panel slot (CommandCenterHub.jsx), and the loadout's sheet. `initialArea`
 * is today's area when the layout arrives.
 */
export function BookWidePanel({ composition, idBase, initialArea, sections, actions, lists, sheet, onCloseSheet, onTabChange, stories = null, onOpenExplore, reducedMotion }) {
  const scope = use(HubBookReadContext);
  const plans = SHARED_RESEARCH_FORM_MODE === 'allowlist' ? use(HubPlansContext) : null;
  const [tab, setTab] = useState(() => (SHARED_RESEARCH_FORM_MODE === 'allowlist' ? openingTabOf(plans, initialArea) : bookTabOf(initialArea)));
  const select = (next) => { onTabChange?.(); setTab(next); };
  return (
    <div data-hub-book-wide={composition} onClickCapture={SHARED_RESEARCH_FORM_MODE === 'allowlist' && CONNECTIONS_MODE !== 'off' ? oneTap : undefined} style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
      <BookTabRow idBase={idBase} tab={SHARED_RESEARCH_FORM_MODE === 'allowlist' ? shownTabOf(plans, tab) : tab} onSelect={select} compact={composition !== HUB_COMPOSITIONS.DESKTOP} />
      {SHARED_RESEARCH_FORM_MODE === 'allowlist' && CONNECTIONS_MODE !== 'off' && shownTabOf(plans, tab) === CONNECTIONS_TAB ? (
        <ConnectionsPanel plans={plans} panelId={bookPanelId(idBase)} tabId={bookTabId(idBase, CONNECTIONS_TAB)} onSelectTab={focusing(select, idBase)} reducedMotion={reducedMotion} />
      ) : SHARED_RESEARCH_FORM_MODE === 'allowlist' && (plans?.pilot || isPlansSection(shownTabOf(plans, tab))) ? (
        <PlansPanel tab={shownTabOf(plans, tab)} panelId={bookPanelId(idBase)} tabId={bookTabId(idBase, shownTabOf(plans, tab))} finding={plans.pilot ? null : findingOf({ view: scope.read.book, sections, actions, onOpenExplore })} sections={sections} actions={actions} sheet={sheet} onCloseSheet={onCloseSheet} onSelectTab={focusing(select, idBase)} reducedMotion={reducedMotion} />
      ) : (
        <BookPanel idBase={idBase} tab={SHARED_RESEARCH_FORM_MODE === 'allowlist' ? shownTabOf(plans, tab) : tab} view={scope.read.book} layout={bookPartsLayoutOf(composition, null)} sections={sections} actions={actions} onSelectTab={focusing(select, idBase)} onOpenResult={resultOpener(sheet)} onOpenExplore={onOpenExplore} reducedMotion={reducedMotion} />
      )}
      <BookSheetsOf view={scope.read.book} sheet={sheet} sections={sections} actions={actions} stories={stories} onCloseSheet={onCloseSheet} select={select} reducedMotion={reducedMotion} />
      {bookLoadoutShown(sheet) ? (
        <BookLoadoutSheet sections={sections} actions={actions} lists={lists} onClose={onCloseSheet} opener={sheet.opener} fallbackFocus={sheet.fallback} reducedMotion={reducedMotion} />
      ) : null}
    </div>
  );
}
