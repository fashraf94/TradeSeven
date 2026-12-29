// src/components/CommandCenter/sections/BookIdeas.jsx
//
// The portfolio hub's slice 4 — THE IDEAS TAB of the book layout (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md
// §2, §4 slice 4; Amendment D PH-51; the design's ResearchArea, ccp-areas.jsx). Drawn only when the layout decision is 'book'
// (BookLayout.jsx BookPanel), at both sites, top to bottom:
//   1. the two doors, "Work an idea" and "Explore", each drawn only where the built surface is open to this player (PH-51): "Work an
//      idea" is today's research door's own (the Shared Research sheet's start view; a research-admitted player only), "Explore" the
//      Search page's Explore tab, open only while EXPLORE_MODE is 'on' (hub/hubFlags.js exploreDoorOpen);
//   2. "Being worked": today's research door — the open investigation's own line with its "Continue", and the research read's error
//      line with its Retry — in today's words (ResearchPanel.jsx ResearchDoor), with "Work an idea" moved up to the doors;
//   3. "In the portfolio": every slot of the view that holds or enters an idea, each the Idea book's own idea detail (IdeaPanel) under
//      its slot and names, as the Idea book's own side panel heads it;
//   4. "Finished": the Idea book's own History (HistoryTab). A row opens the result sheet (BookSheets.jsx BookResultSheet);
//   5. "What each desk considered": folded by default, each desk's drafts as the Idea book's Desks content draws them
//      (DeskSection's "Ideas the desk passed on"), from the view's `desks[].passed`.
// The design's saved-observation line ("Saved. Your agent may draft from it at a close.") is not drawn (spec §5). Nothing here reads,
// measures, waits or listens: the view is the book scope's one read; the door is the shell's section, its actions the shell's.
// A player with the five tabs has no Ideas (hub/plansTabs.js). 1, 2 and 5 are about finding an idea, so for them they stand under the board on
// Plans (`BookFinding`); 3 is the Overview's table, whose rows open the same detail, and 4 is the Partnership tab's.
// Amendment J PH-108: each slot's heading ("Medium-term · XOM · CVX") is drawn in its parts, each kept whole (BookBand.jsx KeptParts).

import React, { useRef, useState } from 'react';
import { HistoryTab, IdeaPanel } from '../../PracticeField/IdeaBookScreen';
import { DeskMark, Eyebrow as BookEyebrow, Quote } from '../../PracticeField/IdeaBookParts';
import { IB, HAIR as IB_HAIR, mono } from '../../PracticeField/ideaBookStyle';
import { IDEA_BOOK_COPY } from '../../PracticeField/ideaBookCopy';
import { bookConsideredDesks, bookPortfolioGroups } from '../hub/bookTabs';
import { HUB_COMPOSITIONS } from '../hub/composition';
import { HUB_COPY as COPY, PORTFOLIO_HUB_COPY as BOOK } from '../hub/hubCopy';
import { formatHubTime } from '../hub/hubDate';
import { RESEARCH_DOOR_STATUS } from '../hub/researchDoorView';
import { C, HAIR } from '../hub/hubStyle';
import { HubButton, HubLink, Icon, LoadingLine, Section, useHubComposition } from '../HubParts';
import { KeptParts } from '../BookBand';

const wrap = { overflowWrap: 'anywhere', minWidth: 0 };

/** The doors' own selector: the research door's error row hands focus to "Work an idea" when a Retry takes the row away. */
const WORK_DOOR = '[data-hub-book-door="work"]';

/**
 * The two doors (PH-51). Each is drawn only with its action: "Work an idea" with the research door's (an admitted player), "Explore"
 * with the Search page's (EXPLORE_MODE 'on'). With neither, the row is not drawn.
 */
function Doors({ onWork, onExplore }) {
  const phone = useHubComposition() === HUB_COMPOSITIONS.PHONE;
  const doors = [
    typeof onWork === 'function' ? <HubButton key="work" kind="accent" icon="pencil" full onPress={onWork} data-hub-book-door="work">{COPY.research.door.work}</HubButton> : null,
    typeof onExplore === 'function' ? <HubButton key="explore" kind="secondary" icon="search" full onPress={onExplore} data-hub-book-door="explore">{BOOK.ideas.explore}</HubButton> : null,
  ].filter(Boolean);
  if (!doors.length) return null;
  return (
    <div data-hub-book-ideas-section="doors" style={{ display: 'grid', gridTemplateColumns: phone ? `repeat(${doors.length}, minmax(0, 1fr))` : `repeat(${doors.length}, 200px)`, gap: 8 }}>
      {doors}
    </div>
  );
}

/**
 * "Being worked": today's research door (ResearchPanel.jsx ResearchDoor), less its "Work an idea", which leads the tab. The open
 * investigation's line and Continue; the read's error line and Retry, its loading line while a Retry is out, and after a press inside the
 * 30 s wait when the next may be pressed (said at the press; no timer). A press that reads takes the error row away: focus moves to
 * "Work an idea" at the press (review C3's rule). Drawn only when there is a line to draw.
 */
function BeingWorked({ door, onContinue, onRetry }) {
  if (!door) return null;
  const error = door.status === RESEARCH_DOOR_STATUS.ERROR;
  if (!door.progress && !error) return null;
  const retry = typeof onRetry === 'function'
    ? (event) => {
      const work = event?.currentTarget?.closest?.('[data-hub-book-ideas]')?.querySelector?.(WORK_DOOR);
      if (onRetry() !== false) work?.focus?.();
    }
    : undefined;
  const waitAt = typeof door.retryNotBefore === 'number' ? COPY.time.et(formatHubTime(door.retryNotBefore, { roundUp: true })) : null;
  return (
    <Section label={BOOK.ideas.beingWorked} data-hub-book-ideas-section="worked">
      <div data-hub-research-door={door.status} style={{ display: 'flex', flexDirection: 'column', gap: 10, borderRadius: 12, background: C.surface, border: `1px solid ${HAIR}`, padding: '10px 12px 11px', minWidth: 0 }}>
        {door.progress && (
          <div data-hub-research-progress={door.progress.sessionId} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', ...wrap }}>
            <span style={{ fontSize: 13, color: C.ink, lineHeight: 1.45, ...wrap }}>{door.progress.line}</span>
            <span data-hub-research-continue=""><HubLink onPress={onContinue}>{COPY.research.door.continue}</HubLink></span>
          </div>
        )}
        {error && (door.refreshing ? <LoadingLine>{COPY.research.loading}</LoadingLine> : (
          <div data-hub-research-door-error="" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 13, color: C.ink2, lineHeight: 1.45 }}>
            <span>{COPY.research.door.error}</span>
            <HubLink onPress={retry}>{COPY.research.retry}</HubLink>
            {waitAt && <span data-hub-research-door-wait="" style={{ fontSize: 12.5, color: C.ink3 }}>{COPY.research.retryAt(waitAt)}</span>}
          </div>
        ))}
      </div>
    </Section>
  );
}

/**
 * "In the portfolio": each slot holding or entering an idea, as the Idea book's own detail under the side panel's heading. The ideas sit
 * in columns of at least 340 px where the panel has room for two (the desktop; the design's lanes there), else one under another — CSS
 * alone, nothing measured.
 */
function InThePortfolio({ view }) {
  const groups = bookPortfolioGroups(view);
  return (
    <Section label={BOOK.ideas.inPortfolio} data-hub-book-ideas-section="portfolio">
      {groups.length ? (
        <div data-hub-book-ideas-grid="" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', gap: 14, alignItems: 'start' }}>
          {groups.map((g) => (
            <div key={g.slot} data-hub-book-idea={g.slot} data-hub-book-idea-state={g.state}>
              <BookEyebrow style={{ marginBottom: 8, paddingLeft: 4 }}><KeptParts text={BOOK.ideas.ideaHeading(g.slotName, g.namesText)} /></BookEyebrow>
              <IdeaPanel g={g} rail />
            </div>
          ))}
        </div>
      ) : (
        <div data-hub-book-ideas-empty="" style={{ fontSize: 13, color: C.ink2, lineHeight: 1.45, padding: '0 4px' }}>{BOOK.ideas.inPortfolioEmpty}</div>
      )}
    </Section>
  );
}

/**
 * The Idea book's History (HistoryTab), whose row opens the result sheet. The rows call their opener with the finished idea's key and
 * no event, so the row that was clicked is kept at the click (capture, before the row's own handler) for the sheet to give focus back
 * to (Safari never focuses a click). Used by the Ideas tab's "Finished" and the Partnership tab's History.
 */
export function BookHistory({ view, onOpenResult }) {
  const row = useRef(null);
  const open = (key) => onOpenResult(key, row.current);
  return (
    <div data-hub-book-history="" onClickCapture={(event) => { row.current = event.target?.closest?.('button') ?? null; }}>
      <HistoryTab view={view} onOpen={open} />
    </div>
  );
}

/** One desk's drafts, as the Idea book's Desks content draws them (IdeaBookScreen.jsx DeskSection, "Ideas the desk passed on"). */
function DeskConsidered({ d }) {
  return (
    <div data-hub-book-considered={d.desk} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {/* Amendment G PH-81: the mark is hidden from screen readers, as everywhere in the hub; the desk's name is written beside it. */}
        <span aria-hidden="true" data-hub-book-considered-mark="" style={{ display: 'flex', flexShrink: 0 }}><DeskMark desk={d.desk} deskName={d.deskName} size={24} /></span>
        <span style={{ fontSize: 13, fontWeight: 700, color: IB.ink, ...wrap }}>{d.deskName}</span>
      </div>
      <div data-hub-book-passed={d.desk}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '4px 10px', marginBottom: 10 }}>
          <BookEyebrow>{IDEA_BOOK_COPY.passedOn}</BookEyebrow><span style={mono(10.5, IB.ink2)}>{d.passed.tally}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {d.passed.drafts.map((c, i) => (
            <div key={i} data-ib-draft={c.outcome} style={{ borderRadius: 12, background: IB.surface, border: IB_HAIR, padding: '10px 12px 11px' }}>
              <div style={{ ...mono(12.5, IB.ink, 700), letterSpacing: '.02em', marginBottom: 7 }}>{c.names}</div>
              {c.thesis ? <Quote size={13} cap={IDEA_BOOK_COPY.draft(c.date)}>{c.thesis}</Quote> : null}
              <div style={{ fontSize: 12.5, color: IB.ink2, marginTop: 7, paddingLeft: 13, lineHeight: 1.4, textWrap: 'pretty' }}>
                <span style={{ color: IB.ink, fontWeight: 700 }}>{c.outcome}</span>{c.why ? `: ${c.why}` : ''}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** "What each desk considered": folded by default (the design's Considered); drawn only when a desk considered drafts. */
function Considered({ view }) {
  const [open, setOpen] = useState(false);
  const desks = bookConsideredDesks(view);
  if (!desks.length) return null;
  return (
    <section aria-label={BOOK.ideas.considered} data-hub-book-ideas-section="considered" style={{ borderTop: `1px solid ${HAIR}`, borderBottom: open ? 'none' : `1px solid ${HAIR}` }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        data-hub-book-considered-toggle=""
        data-hub-inset-focus=""
        style={{ appearance: 'none', font: 'inherit', color: 'inherit', background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: 44, padding: 4, textAlign: 'left', borderRadius: 8 }}
      >
        <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 600, color: C.ink2, lineHeight: 1.3, textWrap: 'pretty' }}>{BOOK.ideas.considered}</span>
        <span style={{ color: C.ink3, display: 'flex' }}><Icon name={open ? 'chevD' : 'chevR'} size={15} /></span>
      </button>
      {open ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '6px 4px 4px' }}>
          {desks.map((d) => <DeskConsidered key={d.desk} d={d} />)}
        </div>
      ) : null}
    </section>
  );
}

/** The parts about finding an idea alone, for a player with the five tabs (PlansTab.jsx). Its mark is the tab's own: the Retry's focus looks for it. */
export function BookFinding({ view, door = null, onWork, onExplore, onContinue, onRetryDoor }) {
  return (
    <div data-hub-book-ideas="finding" style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
      <Doors onWork={onWork} onExplore={onExplore} />
      <BeingWorked door={door} onContinue={onContinue} onRetry={onRetryDoor} />
      <Considered view={view} />
    </div>
  );
}

/**
 * @param {object} props.view         the book's view (the scope's read, `read.book`), as the server built it
 * @param {object} props.door         the shell's research door section (`sections.researchDoor`), or null outside admission
 * @param {Function} [props.onWork]   today's "Work an idea" (the research sheet's start view); absent outside admission
 * @param {Function} [props.onExplore] the Search page's Explore tab; absent unless Explore is open to everyone
 * @param {Function} [props.onContinue] the open investigation's Continue
 * @param {Function} [props.onRetryDoor] the research read's Retry
 * @param {(key: string, row: Element|null) => void} props.onOpenResult  a Finished row's tap
 */
export default function BookIdeas({ view, door = null, onWork, onExplore, onContinue, onRetryDoor, onOpenResult }) {
  return (
    <div data-hub-book-ideas="" style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
      <Doors onWork={onWork} onExplore={onExplore} />
      <BeingWorked door={door} onContinue={onContinue} onRetry={onRetryDoor} />
      <InThePortfolio view={view} />
      <section aria-label={BOOK.ideas.finished} data-hub-book-ideas-section="finished">
        <BookHistory view={view} onOpenResult={onOpenResult} />
      </section>
      <Considered view={view} />
    </div>
  );
}

