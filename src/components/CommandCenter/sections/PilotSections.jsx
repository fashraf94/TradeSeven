// src/components/CommandCenter/sections/PilotSections.jsx
//
// The Plans tab, session 1 — A PILOT PLAYER'S OTHER FOUR PANELS AND THE BAND'S TWO SHEETS: each part of the book layout that reads an
// idea book, in its empty version. An invited player has no book, and several of the book's parts cannot be drawn without one (they
// read its fields), so none of them is used here, nor any of their styles or words: this file takes only the hub's own parts.
//
//   Overview     "Nothing has been bought" and one sentence; "Needs you", as today; the plans they follow, as the Plans tab's own list
//                (FollowedRows.jsx), or that there are none; and today's games and activity
//   Ideas        nothing held, no finished ideas. No doors: the research flow behind them is not a pilot player's
//   Setups       one line
//   Partnership  no finished ideas
//   the sheets   the agent's: today's brief, the empty Updates, and the door to the Plans tab. The archetype's: its name and the Updates
//
// Every line is a fact about a player with no book, never a promise. No effect, timer, listener or observer.

import React, { use } from 'react';
import { BOOK_TABS } from '../hub/bookTabs';
import { bandAgentNameOf } from '../hub/bandModel';
import { PLANS_HUB_COPY as PLANS, PORTFOLIO_HUB_COPY as BOOK } from '../hub/hubCopy';
import { C } from '../hub/hubStyle';
import { PerGameLoadoutContext } from '../hub/perGameLoadoutContext';
import { pilotArchetypeOf, pilotStatusOf } from '../hub/pilotBand';
import { BOARD_HALVES } from '../hub/planBoardModel';
import { PLANS_TAB } from '../hub/plansTabs';
import { HubAgentFormContext } from '../HubAgentForm';
import HubSheet from '../HubSheet';
import { HubLink, Row, Section } from '../HubParts';
import { PhoneOverview } from '../PhoneTabs';
import { NeedsYouStrip, needsYouRowBelow } from './BookOverview';
import BriefSection from './BriefSection';
import { OverviewFollowed } from './FollowedRows';

/** One fact, on its own line. (Its style is written here, not in a constant: a top-level read of the colours ships with the switch off.) */
function Fact({ children }) {
  return <div style={{ fontSize: 13, color: C.ink2, lineHeight: 1.45, padding: '0 4px', textWrap: 'pretty' }}>{children}</div>;
}

/** The plans they follow, a row each, with the door to the tab; with none, that there are none; nothing but the door while no count has come. */
function Followed({ view, onOpenPlans }) {
  const door = <HubLink onPress={onOpenPlans}>{PLANS.pilot.openPlans}</HubLink>;
  if (view?.rows?.some((row) => row.kind === BOARD_HALVES.FOLLOWED)) return <div data-hub-pilot-followed=""><OverviewFollowed onOpenPlans={onOpenPlans} beside={door} /></div>;
  const line = pilotStatusOf(view) ?? (view?.counts?.following === 0 ? PLANS.pilot.noneFollowed : null);
  return (
    <div data-hub-pilot-followed="" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 2 }}>
      {line ? <Fact>{line}</Fact> : null}
      {door}
    </div>
  );
}

function PilotOverview({ plans, sections, actions, onOpenPlans, width }) {
  return (
    <div data-hub-pilot="overview" style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
      <div style={{ padding: '0 4px' }}>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, letterSpacing: '-0.015em', lineHeight: 1.3, color: C.ink }}>{PLANS.nothingBought}</h2>
        <p style={{ margin: '4px 0 0', fontSize: 13.5, lineHeight: 1.45, color: C.ink2, textWrap: 'pretty' }}>{PLANS.pilot.lead}</p>
      </div>
      <NeedsYouStrip
        nextAction={sections.nextAction}
        deploy={sections.deploy}
        onAct={actions.nextAction}
        onLater={actions.laterNextAction}
        holdWiring={actions.nextActionHold}
        holding={actions.nextActionHolding}
        rowBelow={needsYouRowBelow(width)}
      />
      <Followed view={plans.read.view} onOpenPlans={onOpenPlans} />
      <div style={{ marginTop: 10 }}>
        <PhoneOverview sections={sections} actions={actions} />
      </div>
    </div>
  );
}

function PilotIdeas() {
  return (
    <div data-hub-pilot="ideas" style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
      <Section label={BOOK.ideas.inPortfolio}><Fact>{BOOK.ideas.inPortfolioEmpty}</Fact></Section>
      <Section label={BOOK.ideas.finished}><Fact>{PLANS.pilot.noFinishedIdeas}</Fact></Section>
    </div>
  );
}

/** A pilot player's panel for a tab other than Plans. */
export function PilotPanel({ tab, plans, sections, actions, onSelectTab, width = null }) {
  if (tab === BOOK_TABS.OVERVIEW) return <PilotOverview plans={plans} sections={sections} actions={actions} onOpenPlans={() => onSelectTab(PLANS_TAB)} width={width} />;
  if (tab === BOOK_TABS.IDEAS) return <PilotIdeas />;
  if (tab === BOOK_TABS.SETUPS) return <div data-hub-pilot="setups"><Fact>{PLANS.pilot.noSetups}</Fact></div>;
  return <section aria-label={BOOK.partnership.history} data-hub-pilot="partnership"><Fact>{PLANS.pilot.noFinishedIdeas}</Fact></section>;
}

/** The place the sheets keep for what the agents have to say (a later task's): empty, and it says so. For a player with the Plans tab. */
export function UpdatesPlace({ style }) {
  return (
    <Section label={PLANS.updates.label} data-hub-plans-updates="" style={style}>
      <Fact>{PLANS.updates.none}</Fact>
    </Section>
  );
}

const SHEET = { display: 'flex', flexDirection: 'column', gap: 18 };

/** The band's agent half's sheet, for a pilot player: today's brief, the Updates, and the door to the Plans tab. */
export function PilotAgentSheet({ phone = false, sections, actions, onOpenPlans, onClose, opener, fallbackFocus, reducedMotion }) {
  const name = bandAgentNameOf(use(HubAgentFormContext)) ?? BOOK.band.agentFallback;
  return (
    <HubSheet title={BOOK.agentSheet.title} eyebrow={name} phone={phone} onClose={onClose} opener={opener} fallbackFocus={fallbackFocus} reducedMotion={reducedMotion}>
      <div data-hub-pilot-sheet="agent" style={SHEET}>
        <BriefSection brief={sections.brief} onRetry={actions.retryBrief} />
        <UpdatesPlace />
        <Row onPress={onOpenPlans} style={{ minHeight: 44, padding: '6px 4px' }}><span data-hub-pilot-door="plans" style={{ fontSize: 13.5, fontWeight: 600 }}>{PLANS.pilot.openPlans}</span></Row>
      </div>
    </HubSheet>
  );
}

/** The band's archetype half's sheet, for a pilot player: the archetype they equipped, and the Updates. */
export function PilotArchetypeSheet({ phone = false, onClose, opener, fallbackFocus, reducedMotion }) {
  const name = pilotArchetypeOf(use(PerGameLoadoutContext)?.agent)?.name ?? null;
  return (
    <HubSheet title={BOOK.band.archetypeFallback} phone={phone} onClose={onClose} opener={opener} fallbackFocus={fallbackFocus} reducedMotion={reducedMotion}>
      <div data-hub-pilot-sheet="archetype" style={SHEET}>
        {name ? <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.01em', color: C.ink, lineHeight: 1.25, overflowWrap: 'anywhere' }}>{name}</div> : null}
        <UpdatesPlace />
      </div>
    </HubSheet>
  );
}
