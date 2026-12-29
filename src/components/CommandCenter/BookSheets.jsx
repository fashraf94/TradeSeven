// src/components/CommandCenter/BookSheets.jsx
//
// The portfolio hub's slice 4 — THE BOOK LAYOUT'S THREE NEW SHEETS (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md
// §2, §4 slice 4; Amendment D PH-51). Each is a HubSheet: it joins the hub's overlay stack, sits above the game strip and BottomNav
// (HUB_LAYERS.sheet), makes the page behind it inert, and gives focus back to what opened it. Rendered by the book layout's bodies
// (BookLayout.jsx), only when the layout decision is 'book'.
//   - BookResultSheet: a finished idea's result (Phase 0 §4 B4: the Idea book's own ResultSheet is a fixed overlay at z 2 that leans
//     on the page's own inert wrapper and holds an effect, so the hub cannot draw it). Its body is the finished item's own fields, the
//     server's words, drawn in the Idea book's own parts and words as ResultSheet draws them: the ended line, the five columns, "Not
//     measurable" with its reasons, the idea and the last call. CommandCenterHub.bookSheets.jsdom.test.jsx pins its words to
//     ResultSheet's for every finished idea of the B5 scenes.
//   - BookAgentSheet: the band's agent half (the design's AgentSheet): today's brief (today's BriefSection, whose own More is the door
//     to the full brief: the app has no other brief surface), "Worth exploring" for a research-admitted player (the story selector's
//     stories, and today's "Work an idea", whose start view offers them; PH-51), and its desk in one line, the view's words (the
//     desk's name and lane), with a door to the Ideas tab.
//   - BookArchetypeSheet: the band's archetype half (the design's ArchSheet): who runs the short-term slot (the view's archetype, by the band's
//     name rule), its desk in one line, the view's words, and a door to the Setups tab. Nothing else (PH-11: no list of archetypes).
// Amendment J (Practice Field B7): the agent's sheet names the agent by the view's `agent.name` first (PH-107; hub/bandModel.js
// bandAgentNameFor); the agent's desk line, the archetype's sheet's title and the result's eyebrow keep each slot word whole (PH-108;
// BookBand.jsx KeptParts and Whole), their words unchanged.
// No effect, timer, listener or observer (commandCenterHub.mount.guard.test.js scans this file): HubSheet's registration is its own.

import React, { use } from 'react';
import { CallWord, DeskMark, Eyebrow as BookEyebrow, Quote } from '../PracticeField/IdeaBookParts';
import { IB, HAIR as IB_HAIR, BOOK_TEXT, mono, signColor } from '../PracticeField/ideaBookStyle';
import { IDEA_BOOK_COPY, thesisCapOf } from '../PracticeField/ideaBookCopy';
import { BOOK_DESK_IDS, WORTH_EXPLORING_LIMIT, bookDeskOf } from './hub/bookTabs';
import { bandArchetypeOf, bandAgentNameFor, bandAgentNameOf } from './hub/bandModel';
import { HubBookReadContext, HubPlansContext } from './hub/hubBookRead';
import { HUB_COPY as COPY, PLANS_HUB_COPY as PLANS, PORTFOLIO_HUB_COPY as BOOK } from './hub/hubCopy';
import { C } from './hub/hubStyle';
import { HubAgentFormContext } from './HubAgentForm';
import { KeptParts, Whole } from './BookBand';
import HubSheet from './HubSheet';
import { Row, Section } from './HubParts';
import BriefSection from './sections/BriefSection';
import { SHARED_RESEARCH_FORM_MODE } from '../../config/sharedResearchFlags';
import { UpdatesPlace } from './sections/PilotSections';

const wrap = { overflowWrap: 'anywhere', minWidth: 0 };

/** A finished idea's result, in a hub sheet. `f` is one of the view's `history.items`. */
export function BookResultSheet({ f, phone = false, onClose, opener, fallbackFocus, reducedMotion }) {
  return (
    <HubSheet title={f.namesText} eyebrow={<KeptParts text={BOOK.result.eyebrow(f.slotLabel)} />} label={BOOK.result.label} phone={phone} width={560} onClose={onClose} opener={opener} fallbackFocus={fallbackFocus} reducedMotion={reducedMotion}>
      <div data-hub-book-result="" style={{ color: IB.ink, marginTop: -12 }}>
        <div data-hub-book-result-ended="" style={{ ...BOOK_TEXT, fontSize: 13, color: IB.ink }}>{BOOK.result.ended(f.ended, f.endedOn)}</div>
        {f.columns ? (
          <div data-ib="result-columns" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0,1fr))', marginTop: 14, borderRadius: 12, background: IB.surface, border: IB_HAIR, overflow: 'hidden' }}>
            {f.columns.map((c, i) => (
              <div key={c.key} style={{ padding: '9px 4px 10px', borderLeft: i ? IB_HAIR : 'none', textAlign: 'center', minWidth: 0 }}>
                <div style={{ ...mono(9, IB.ink3, 600), letterSpacing: '.06em', textTransform: 'uppercase', lineHeight: 1.3, minHeight: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', ...wrap }}>{c.label}</div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: IB.ink, marginTop: 6, lineHeight: 1.3, ...wrap }}>{c.value}</div>
                {c.sub ? <div style={{ ...mono(10.5, c.dir ? signColor(c.dir) : IB.ink3), marginTop: 3, lineHeight: 1.3, overflowWrap: 'anywhere' }}>{c.sub}</div> : null}
              </div>
            ))}
          </div>
        ) : null}
        {f.notMeasurable ? <div style={{ ...BOOK_TEXT, marginTop: 12 }}><span style={{ color: IB.ink, fontWeight: 700 }}>{BOOK.result.notMeasurable}</span>: {f.notMeasurable.reasons.join(' ')}</div> : null}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 16 }}>
          {f.thesis ? <div><BookEyebrow style={{ marginBottom: 10 }}>{IDEA_BOOK_COPY.idea}</BookEyebrow><Quote size={13.5} cap={thesisCapOf(f.thesis)}>{f.thesis.text}</Quote></div> : null}
          {f.lastCall ? (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}><BookEyebrow>{IDEA_BOOK_COPY.lastCall}</BookEyebrow><CallWord kind={f.lastCall.kind} /></div>
              <Quote size={13.5} cap={IDEA_BOOK_COPY.afterClose(f.lastCall.deskName, f.lastCall.date)}>{f.lastCall.text}</Quote>
            </div>
          ) : null}
        </div>
      </div>
    </HubSheet>
  );
}

/**
 * A desk in one line, the view's words: its mark, its name and, where `lane` is on, its lane ("Atlas’s desk · Medium-term · Long-term").
 * Nothing when the view has none. The archetype's sheet draws it without the lane (the round before the flip; Amendment F PH-74, review
 * CF-8): the server's archetype lane is "{archetype} · Short-term", which beside the desk's name said the archetype twice. The name and
 * the lane are drawn in their parts, each kept whole (Amendment J PH-108: a slot word never breaks inside itself).
 */
function DeskLine({ desk, lane = true }) {
  if (!desk) return null;
  return (
    <div data-hub-book-desk-line={desk.desk} style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
      {/* The round before the flip (the slice 4 report's R-7): the mark is hidden from screen readers, so the desk's name is heard once,
          in the line beside it ("Atlas’s desk mark", then "Atlas’s desk", before). */}
      <span aria-hidden="true" data-hub-book-desk-mark="" style={{ display: 'flex', flexShrink: 0 }}><DeskMark desk={desk.desk} deskName={desk.deskName} size={28} /></span>
      <div style={{ fontSize: 13.5, lineHeight: 1.4, color: C.ink, textWrap: 'pretty', ...wrap }}>
        <span style={{ fontWeight: 600 }}><KeptParts text={desk.deskName} /></span>
        {lane && desk.lane ? <span style={{ color: C.ink2 }}>{COPY.sep}<KeptParts text={desk.lane} /></span> : null}
      </div>
    </div>
  );
}

/**
 * The band's agent half's sheet. `stories` is the story selector's list for a research-admitted player (null outside admission);
 * `onWork` today's "Work an idea"; `onOpenIdeas` the door to the Ideas tab, or to Plans for a player with the five tabs, who has no Ideas.
 */
export function BookAgentSheet({ phone = false, sections, actions, stories = null, onWork, onOpenIdeas, onClose, opener, fallbackFocus, reducedMotion }) {
  const view = use(HubBookReadContext)?.read?.book ?? null;
  // Amendment J PH-107: the view's agent.name, then the hub's own agent's, then "Your agent".
  const name = bandAgentNameFor(view, bandAgentNameOf(use(HubAgentFormContext))) ?? BOOK.band.agentFallback;
  const shown = Array.isArray(stories) ? stories.slice(0, WORTH_EXPLORING_LIMIT) : [];
  return (
    <HubSheet title={BOOK.agentSheet.title} eyebrow={name} phone={phone} onClose={onClose} opener={opener} fallbackFocus={fallbackFocus} reducedMotion={reducedMotion}>
      <div data-hub-book-sheet="agent" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Today's brief: today's BriefSection, which is its own named region with its own heading (review S4G-5, S4R-4: one of each). */}
        <div data-hub-book-sheet-section="brief">
          {/* The Plans tab, session 1: a player who has the tab has the Updates place under the brief, and under the archetype's name below. */}
          {SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.tab ? <><BriefSection brief={sections.brief} onRetry={actions.retryBrief} /><UpdatesPlace style={{ marginTop: 18 }} /></> : <BriefSection brief={sections.brief} onRetry={actions.retryBrief} />}
        </div>
        {/* PH-51: only for a research-admitted player, and only with stories to offer, each one the start view also offers. */}
        {typeof onWork === 'function' && shown.length ? (
          <Section label={BOOK.agentSheet.worthExploring} data-hub-book-sheet-section="explore">
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {shown.map((s) => (
                <li key={s.itemRef?.recordId ?? s.headline} data-hub-book-story={s.itemRef?.recordId ?? ''} style={{ fontSize: 13.5, color: C.ink, lineHeight: 1.45, textWrap: 'pretty', ...wrap }}>
                  {s.headline}
                  {s.reporterName ? <span style={{ display: 'block', fontSize: 12, color: C.ink3, marginTop: 2 }}>{s.reporterName}</span> : null}
                </li>
              ))}
            </ul>
            <Row onPress={onWork} style={{ minHeight: 44, padding: '6px 4px' }}><span data-hub-book-sheet-door="work" style={{ fontSize: 13.5, fontWeight: 600 }}>{COPY.research.door.work}</span></Row>
          </Section>
        ) : null}
        <Section label={BOOK.agentSheet.desk} data-hub-book-sheet-section="desk">
          <DeskLine desk={bookDeskOf(view, BOOK_DESK_IDS.agent)} />
          <Row onPress={onOpenIdeas} style={{ minHeight: 44, padding: '6px 4px' }}><span data-hub-book-sheet-door="ideas" style={{ fontSize: 13.5, fontWeight: 600 }}>{SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.tab ? PLANS.pilot.openPlans : BOOK.agentSheet.openIdeas}</span></Row>
        </Section>
      </div>
    </HubSheet>
  );
}

/**
 * The band's archetype half's sheet: who runs the short-term slot, its desk in one line, and the door to the Setups tab. Under the title
 * (the role, "Who runs your short-term slot") the archetype's name alone: no role line repeats the title, and the desk line drops the
 * server's lane (the round before the flip; Amendment F PH-74, review CF-8).
 */
export function BookArchetypeSheet({ phone = false, onOpenSetups, onClose, opener, fallbackFocus, reducedMotion }) {
  const view = use(HubBookReadContext)?.read?.book ?? null;
  const name = bandArchetypeOf(view).name ?? BOOK.band.archetypeFallback;
  return (
    <HubSheet title={<Whole text={BOOK.archetypeSheet.title} />} label={BOOK.archetypeSheet.title} phone={phone} onClose={onClose} opener={opener} fallbackFocus={fallbackFocus} reducedMotion={reducedMotion}>
      <div data-hub-book-sheet="archetype" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div data-hub-book-runs="" style={{ minWidth: 0 }}>
          {SHARED_RESEARCH_FORM_MODE === 'allowlist' && use(HubPlansContext)?.tab ? <><div style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.01em', color: C.ink, lineHeight: 1.25, ...wrap }}>{name}</div><UpdatesPlace style={{ marginTop: 18 }} /></> : <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.01em', color: C.ink, lineHeight: 1.25, ...wrap }}>{name}</div>}
        </div>
        <Section label={BOOK.archetypeSheet.desk} data-hub-book-sheet-section="desk">
          <DeskLine desk={bookDeskOf(view, BOOK_DESK_IDS.archetype)} lane={false} />
          <Row onPress={onOpenSetups} style={{ minHeight: 44, padding: '6px 4px' }}><span data-hub-book-sheet-door="setups" style={{ fontSize: 13.5, fontWeight: 600 }}>{BOOK.archetypeSheet.openSetups}</span></Row>
        </Section>
      </div>
    </HubSheet>
  );
}
