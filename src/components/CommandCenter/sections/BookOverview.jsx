// src/components/CommandCenter/sections/BookOverview.jsx
//
// The portfolio hub's slice 3 — THE OVERVIEW of the book layout (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md
// §2, §4 slice 3, PH-1, PH-10, PH-12; Amendment A PH-26 to PH-28). Drawn only when the layout decision is 'book' (BookLayout.jsx),
// at both sites, top to bottom:
//   1. the book line — the Idea book's own part (BookLine);
//   2. "Needs you" — today's next action as one slim line: the candidate's own title, its own action (the first deployment's is
//      the deploy provider's hold, as on the card; every other kind's the design's teal text action with a chevron, Amendment G
//      PH-76) and today's "Later". Whatever the hub's selector returns, of every kind; nothing when it returns nothing (PH-26). Its
//      why and detail lines are the card's, not this strip's;
//   3. the desk rows — the Idea book's strip (Strip). A tap opens Setups for the archetype's desk and Ideas for the agent's;
//   4. the positions table — the Idea book's own (PosTable), every state it draws today, with the Cash row off (the parts' option,
//      PracticeField/ideaBookPartsOptions.js). A row or a slot header opens its built detail in place under it, at every width
//      (PH-27). One open at a time, as on the screen;
//   5. the marks stamp — the table's own last line ("Marks as of the close …");
//      then, with the form switch on and a plan followed, a short row for each plan they follow, which leads to it in Monitoring
//      (FollowedShort.jsx; the founder's decision of Dec 28, 2026). For a player with the five tabs the agent's desk row says Plans, where it
//      leads. Both sites are literal ternaries on that switch, so with it off this file is the code it was;
//   6. under the table, in today's order: the games rows, reviews available, the Game history row, Recent activity and the daily
//      brief — today's phone Overview list itself (PhoneTabs.jsx PhoneOverview), which in this layout draws no next-action card
//      (the strip above has it) and, on the wide compositions, the wide words and activity limit (PH-1).
// The parts take their layout from the hub (hub/bookTabs.js bookPartsLayoutOf, PH-28), handed in. Nothing here measures, reads,
// waits or listens: the view is the book scope's one read (HubBookScope.jsx), the rest are the shell's sections and actions.

import React, { use, useState } from 'react';
import { SHARED_RESEARCH_FORM_MODE } from '../../../config/sharedResearchFlags';
import { BookLine, PosTable, Strip } from '../../PracticeField/IdeaBookScreen';
import { IdeaBookPartsOptions } from '../../PracticeField/ideaBookPartsOptions';
import { deployDisplay } from '../hub/deployDisplay';
import { HubPlansContext } from '../hub/hubBookRead';
import { HUB_COPY as COPY, PLANS_HUB_COPY as PLANS, PORTFOLIO_HUB_COPY as BOOK } from '../hub/hubCopy';
import { NEXT_ACTION_KINDS } from '../hub/nextAction';
import { BOOK_TABS, bookTabForDesk } from '../hub/bookTabs';
import { C, tint } from '../hub/hubStyle';
import { HubButton, Icon } from '../HubParts';
import { PhoneOverview } from '../PhoneTabs';
import OverviewFollowed from './FollowedShort';
import HubHold from './HubHold';

/**
 * The parts' options in the hub: no Cash row (the design's `cash={false}`, ccp5-parts.jsx), and each desk row named for the tab it
 * opens here (review S3W-4).
 */
const HUB_PARTS = /* @__PURE__ */ Object.freeze({
  cash: false,
  deskLabel: (item) => BOOK.deskRowLabel(item.deskName, item.text, BOOK.tabs[bookTabForDesk(item.desk)]),
});
/** The same for a player with the five tabs: what Ideas is in the four is Plans in theirs. */
const HUB_PARTS_OF_FIVE = /* @__PURE__ */ Object.freeze({
  cash: false,
  deskLabel: (item) => BOOK.deskRowLabel(item.deskName, item.text, bookTabForDesk(item.desk) === BOOK_TABS.IDEAS ? PLANS.tab : BOOK.tabs[bookTabForDesk(item.desk)]),
});

/**
 * The cleanup after the flip (Amendment G PH-76, replacing PH-71; review S3F-8): the open-game, review and Huddle kinds' action is the
 * design's text action (ccp4-table.jsx NeedStrip4) — its words in the design's teal at 12.5 px bold, then a chevron, with no fill, no
 * border of its own and no glow. It is today's ghost button underneath, so its spoken name (its words; the chevron is not read), its
 * handler, its disabled state with no handler, and its 44 px target on the phone are today's. The teal is set only while it can act.
 */
function needsYouActionStyle(canAct) {
  return { padding: '0 6px', gap: 2, ...(canAct ? { color: C.teal } : null) };
}

/**
 * Amendment H PH-92 (the cleanup's Q-4): below this hub width the strip puts its action and "Later" on their own row under the title, at
 * every kind; at it and wider the title gives way beside them (PH-76). The width is the hub's own, handed in; nothing measures.
 */
export const NEEDS_YOU_ROW_BELOW = 390;

/** PH-92: whether a hub this wide puts the strip's actions on their own row (a width not known yet reads as not). */
export function needsYouRowBelow(width) {
  return typeof width === 'number' && width > 0 && width < NEEDS_YOU_ROW_BELOW;
}

/**
 * "Needs you" (PH-12, PH-26): the next action the hub's selector returns, as one slim line. The first deployment's action is the
 * deploy provider's hold (`holdWiring` / `holding`, the card's own control id), so its words and its phases are the card's: its
 * label is the card's own "Hold to deploy" (COPY.deploy.hold; review S3F-3, Amendment B PH-33 R9), never the candidate's short
 * "Deploy", because a tap does nothing on a hold. Its screen-reader name and its "Locked in" are HubHold's, as on the card. Every other
 * kind's action is the design's text action beside "Later" (PH-76). `rowBelow` (PH-92): the actions take their own row under the title.
 */
export function NeedsYouStrip({ nextAction, deploy, onAct, onLater, holdWiring = null, holding = null, rowBelow = false }) {
  const candidate = nextAction?.status === 'ready' ? nextAction.candidate : null;
  if (!candidate) return null;
  const isDeploy = candidate.key === NEXT_ACTION_KINDS.DEPLOY;
  return (
    <div
      role="group"
      aria-label={BOOK.needsYou}
      data-hub-needs-you={candidate.key}
      style={{
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 4, minHeight: 44, padding: '4px 4px 4px 12px',
        borderRadius: 10, background: tint('teal', 0.07), border: `1px solid ${tint('teal', 0.3)}`,
      }}
    >
      {/* PH-76: beside the slim text action the title gives way (a 120 px basis, the build's own number, measured in Edge: one row at 390,
          the title wrapping beside the action, as the design's NeedStrip4 draws the strip); narrower, the actions take a row of their own
          under the title, as before. The first deployment's hold is wider, so its title keeps today's 150 px (the review's B3): beside the
          hold a 120 px title would take three lines. */}
      {/* PH-92: below 390 the title takes the strip's whole first row, so the actions take their own row under it. */}
      <span data-hub-needs-you-title="" style={{ flex: rowBelow ? '1 1 100%' : isDeploy ? '1 1 150px' : '1 1 120px', minWidth: 0, fontSize: 13, fontWeight: 600, color: C.ink, lineHeight: 1.3, textWrap: 'pretty' }}>
        {candidate.title}
      </span>
      <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0, marginLeft: 'auto' }}>
        {isDeploy ? (
          <HubHold compact canStart={deployDisplay(deploy).canStart} label={COPY.deploy.hold} wiring={holdWiring} holding={holding} />
        ) : (
          <HubButton kind="ghost" small onPress={onAct} data-hub-needs-you-action="" style={needsYouActionStyle(typeof onAct === 'function')}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, fontSize: 12.5, fontWeight: 700 }}>
              {candidate.cta}
              <span aria-hidden="true" data-hub-needs-you-chevron="" style={{ display: 'inline-flex' }}><Icon name="chevR" size={13} /></span>
            </span>
          </HubButton>
        )}
        <HubButton kind="ghost" small onPress={onLater} data-hub-later="">{COPY.nextAction.later}</HubButton>
      </span>
    </div>
  );
}

/**
 * @param {object} props.view     the book's view (the scope's read, `read.book`), as the server built it
 * @param {'p320'|'p390'|'desk'} props.layout  the parts' layout, from the hub's composition (PH-28)
 * @param {object} props.sections the shell's sections (the next action, the deploy state, games, activity, brief, career)
 * @param {object} props.actions  the shell's actions, and with the form switch on `openMonitoring`: the way to that section (BookLayout.jsx)
 * @param {(desk: string) => void} props.onDesk  a desk row's tap: its desk id
 */
export default function BookOverview({ view, layout, sections, actions, onDesk, width = null }) {
  const [open, setOpen] = useState(null);
  return (
    <div data-hub-book-overview="" style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
      <BookLine line={view.line} layout={layout} />
      <NeedsYouStrip
        nextAction={sections.nextAction}
        deploy={sections.deploy}
        onAct={actions.nextAction}
        onLater={actions.laterNextAction}
        holdWiring={actions.nextActionHold}
        holding={actions.nextActionHolding}
        rowBelow={needsYouRowBelow(width)}
      />
      <IdeaBookPartsOptions.Provider value={SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.tab ? HUB_PARTS_OF_FIVE : HUB_PARTS}>
        <Strip items={view.strip} onDesk={onDesk} />
        <PosTable view={view} layout={layout} open={open} setOpen={setOpen} />
      </IdeaBookPartsOptions.Provider>
      {SHARED_RESEARCH_FORM_MODE === 'allowlist' ? (
        <>
          <OverviewFollowed onOpenMonitoring={actions.openMonitoring} />
          <div data-hub-book-under="" style={{ marginTop: 10 }}>
            <PhoneOverview sections={sections} actions={actions} />
          </div>
        </>
      ) : (
        <div data-hub-book-under="" style={{ marginTop: 10 }}>
          <PhoneOverview sections={sections} actions={actions} />
        </div>
      )}
    </div>
  );
}
