// src/components/CommandCenter/sections/PlanPage.jsx
//
// The Plans tab, session 2 — ONE PLAN'S OWN PAGE, the holding page (the go of 23 Dec 2026, section 4): its saved facts, from the reads the
// server already has, and Follow or Stop. The plan page's own task fills it; its place, its way in and its way back stay.
//   - It takes the panel's place, and on the wide compositions the whole width: the side column goes under it (FULL_WIDTH_CSS, a style that
//     goes with the page). Nothing is unmounted, and Deploy stays on the page.
//   - THE CHART (the plan page's own task, the go of 23 Dec 2026) is `chart`, and sections/PlanPlayer.jsx says what it can be. Null is a finished
//     page: what could go wrong and Confidence stand side by side, and nothing says a chart is missing.
//   - The facts are the server's: the row's, and the five parts of the research, each only when it is filled. No price, no code. A source is
//     a link the player may open; only a web address is one (src/services/directionPlansService.js linkOf).
//   - Follow and Stop are taps and nothing else. What the server refuses (at five plans; a plan changed elsewhere) is its own line, and the
//     page then shows the plan as the server says it is.
//   - STOP ASKS FIRST (the founder's ruling of 23 Dec 2026): a stopped plan is never offered again. The first press sends nothing and opens
//     one step in the control's own place: what a stop means, where Stop was and as tall, so a second tap there does nothing; then "Keep following",
//     and the "Stop following" that does it. The step goes once it is answered, whatever the answer.
//   - "Nothing has been bought" is on it always, and beside a level what confidence is not.
// Opened by a tap it takes the focus at its top; closed, the row takes it back (both given by sections/PlansTab.jsx). A control that goes as
// it is pressed hands the focus to the page, never to the control that comes in its place: Follow becomes Stop, and a stop is for good. The
// one exception is the step itself: "Keep following" takes the focus as it opens.
// No effect, timer, listener or observer.

import React, { useId, useState } from 'react';
import { formatHubMarketDate } from '../hub/activityDates';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR, PHONE_TARGET } from '../hub/hubStyle';
import { Card, HubButton, HubLink, Icon, Label, LoadingLine, Mono } from '../HubParts';
import { Unseen, joined, quoted } from './PlanParts';
import PlanStage from './PlanPlayer';
import { ConfidenceCard, RiskCard } from './PlanSideCards';

/** The two wide compositions while a page is open: this layout's own three places (BookLayout.jsx bookWideGrid) in one column, Deploy under
 *  the page. The stacked composition and the phone have one column already. */
const FULL_WIDTH_CSS = '[data-hub-body="desktop"], [data-hub-body="tablet"] { grid-template-columns: minmax(0, 1fr) !important; grid-template-areas: "stage" "panel" "side" !important; }';

/** The page an element is on. */
const pageOf = (el) => el.closest('[data-hub-plan-page]');

/** A source's site, as a player knows it. */
const siteOf = (link) => new URL(link).hostname.replace(/^www\./, '');

/** A source opens beside the app, and is told nothing of where it was opened from. */
const OUTSIDE = /* @__PURE__ */ Object.freeze({ target: '_blank', rel: 'noopener noreferrer' });

function Part({ name, children }) {
  return (
    <Card data-hub-plan-part={name} style={{ minWidth: 0 }}>
      <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: C.ink2 }}>{PLANS.run.parts[name]}</h3>
      <div style={{ marginTop: 5, fontSize: 14.5, lineHeight: 1.5, color: C.ink, overflowWrap: 'anywhere', textWrap: 'pretty' }}>{children}</div>
    </Card>
  );
}

const small = { margin: '6px 0 0', fontSize: 12.5, lineHeight: 1.45 };

/** The parts of the research that have no place of their own on the page: what would prove it wrong is the side card's. */
function SavedParts({ saved }) {
  const { question, fact, peers, nextCheck } = saved;
  return (
    <div data-hub-plan-saved="" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: 12, alignItems: 'start' }}>
      {question ? <Part name="question">{question}</Part> : null}
      {fact ? (
        <Part name="fact">
          {fact.text}
          {fact.link || fact.day ? (
            <p style={{ ...small, color: C.ink2 }}>
              {fact.link ? <a href={fact.link} {...OUTSIDE} style={{ color: C.teal, fontWeight: 600 }}>{siteOf(fact.link)}</a> : null}
              {fact.link && fact.day ? ' · ' : null}
              {fact.day ? formatHubMarketDate(fact.day) : null}
            </p>
          ) : null}
        </Part>
      ) : null}
      {peers.length > 0 ? (
        <Part name="peers">
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 7 }}>
            {peers.map((peer) => (
              <li key={`${peer.symbol} ${peer.name}`}>
                <strong style={{ fontWeight: 600 }}>{peer.name}</strong> <Mono style={{ fontSize: 12, color: C.ink2 }}>{peer.symbol}</Mono>
                {peer.why ? <span style={{ display: 'block', fontSize: 13, color: C.ink2 }}>{peer.why}</span> : null}
              </li>
            ))}
          </ul>
        </Part>
      ) : null}
      {nextCheck ? (
        <Part name="nextCheck">
          {nextCheck.day ? <strong style={{ fontWeight: 600 }}>{formatHubMarketDate(nextCheck.day)}</strong> : null}
          {nextCheck.what ? <span style={{ display: 'block' }}>{nextCheck.what}</span> : null}
        </Part>
      ) : null}
    </div>
  );
}

/** Given to a control's ref, which React calls once as it comes: it takes the focus. */
const arriveHere = (el) => el?.focus({ preventScroll: true });

/** Follow, for a plan to choose; Stop, for one that is followed; neither for one that has ended. */
function PlanAction({ page, onFollow, onStop }) {
  const { facts, busy, error } = page;
  const ready = page.status === 'ready';
  const question = useId();
  // The opening of the page the player asked to stop, so the step is never there for another.
  const [asked, setAsked] = useState(null);
  const canStop = page.kind === 'followed' && facts?.following === true;
  const asking = canStop && asked === page.opened;
  const line = error && ready ? error.message ?? (error.network ? PLANS.dropped : PLANS.failed) : null;
  /** `act` says whether the pressed control goes. The focus goes to the page, from it or from the one beside it, unless the player has moved it elsewhere. */
  const press = (act) => async (event) => {
    const top = pageOf(event.currentTarget);
    if (await act() && (document.activeElement === document.body || document.activeElement.matches('[data-hub-plan-action]'))) top.focus({ preventScroll: true });
  };
  /** An answer to the step: it goes, also when the server refused, so the next stop asks again. None while a stop is out. */
  const answered = (act) => press(async () => {
    if (busy !== null) return false;
    await act();
    setAsked(null);
    return true;
  });
  const button = (kind, words, onPress, mark, more) => (
    // It stays a button while the answer is out, so it keeps the focus; the hook sends one request for it.
    <HubButton key={mark} kind={kind} onPress={ready ? onPress : undefined} aria-busy={busy !== null} aria-disabled={busy !== null ? true : undefined} data-hub-plan-action={mark} style={busy !== null ? { opacity: 0.6 } : undefined} {...more}>{words}</HubButton>
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
      {asking ? <p id={question} data-hub-plan-stop-asks="" style={{ margin: 0, minHeight: PHONE_TARGET, maxWidth: 380, fontSize: 13.5, lineHeight: 1.5, color: C.ink, textWrap: 'pretty' }}>{PLANS.page.stopAsks}</p> : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px' }}>
        {page.kind === 'choose' ? <>{button('primary', PLANS.page.follow, press(onFollow), 'follow')}<span style={{ fontSize: 13, color: C.ink2 }}>{PLANS.page.nothingIsBought}</span></> : null}
        {canStop && !asking ? button('secondary', PLANS.page.stop, () => { if (busy === null) setAsked(page.opened); }, 'stop') : null}
        {asking ? button('primary', PLANS.page.keep, answered(() => {}), 'keep', { ref: arriveHere, 'aria-describedby': question }) : null}
        {asking ? button('secondary', PLANS.page.stop, answered(onStop), 'stop-yes', { 'aria-describedby': question }) : null}
      </div>
      <div role="status" data-hub-plan-action-error={line ? '' : undefined} style={line ? { fontSize: 13.5, lineHeight: 1.5, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' } : { position: 'absolute' }}>
        {line}
        {/* What it did, for a screen reader: the server's line, drawn in the plan's story below. */}
        {!line && page.said ? <Unseen>{page.said}</Unseen> : null}
      </div>
    </div>
  );
}

/**
 * @param {object} p.row       the plan's row as the board holds it now, or as it was when the page opened
 * @param {Function} p.arrive  the page's ref: the focus, as it opens
 * @param {object}   [p.chart] the plan's chart, as sections/PlanPlayer.jsx takes it; `onRetryChart` asks for it again
 * @param {object}   [p.clock] a test's own clock for the play
 */
export default function PlanPage({ page, row, chart = null, onRetryChart, clock, arrive, onBack, onRetry, onFollow, onStop }) {
  const { facts } = page;
  const story = facts?.story ?? [];
  const broken = page.status === 'error';
  const wrongIf = facts?.saved.wrongIf;
  const lines = [row.span?.words, joined(row.risk?.word, row.risk?.usualMove), row.answerBy, row.health?.words].filter(Boolean);
  return (
    <article ref={arrive} tabIndex={-1} aria-label={row.name ? `${row.name}, ${row.symbol}` : row.symbol} data-hub-plan-page={page.kind} style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0, scrollMarginTop: 64 }}>
      <style data-hub-plan-wide="">{FULL_WIDTH_CSS}</style>
      <div>
        <HubButton kind="ghost" small onPress={onBack} data-hub-plan-back="" style={{ padding: '0 8px 0 0' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="chevR" size={15} style={{ transform: 'scaleX(-1)' }} />{PLANS.page.back}</span>
        </HubButton>
      </div>
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px 28px' }}>
        <div style={{ flex: '1 1 300px', minWidth: 0 }}>
          <h2 style={{ margin: 0, fontSize: 25, lineHeight: 1.25, letterSpacing: '-0.02em', color: C.ink, overflowWrap: 'anywhere' }}>{row.name} <Mono style={{ fontSize: 14, fontWeight: 600, letterSpacing: 0, color: C.ink2 }}>{row.symbol}</Mono></h2>
          {row.ended ? <p data-hub-plan-ended="" style={{ margin: '5px 0 0', fontSize: 14, fontWeight: 600, color: C.ink }}>{row.ended}</p> : null}
          {row.idea ? <p style={{ margin: '5px 0 0', fontSize: 15.5, lineHeight: 1.5, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{row.idea}</p> : null}
          {row.direction ? <p style={{ ...small, color: C.ink2, overflowWrap: 'anywhere' }}>{quoted(row.direction)}</p> : null}
          {lines.length > 0 ? <p style={{ ...small, display: 'flex', flexWrap: 'wrap', gap: '2px 18px', fontSize: 13.5, color: C.ink2 }}>{lines.map((line) => <span key={line}>{line}</span>)}</p> : null}
        </div>
        <PlanAction page={page} onFollow={onFollow} onStop={onStop} />
      </header>
      <PlanStage chart={chart} onRetryChart={onRetryChart} row={row} clock={clock}>
        {wrongIf ? <RiskCard wrongIf={wrongIf} report={chart?.picture?.plan?.nextReport} /> : null}
        <ConfidenceCard row={row} />
      </PlanStage>
      <p data-hub-plans-nothing-bought="" style={{ margin: 0, fontSize: 14, fontWeight: 600, color: C.ink }}>{PLANS.nothingBought}</p>
      {/* Always in the page, so a screen reader hears its line when it comes. */}
      <div role="status" data-hub-plan-error={broken ? '' : undefined} style={page.status === 'ready' ? { position: 'absolute' } : { display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4, fontSize: 14, lineHeight: 1.45, color: C.ink }}>
        {page.status === 'loading' ? <LoadingLine>{PLANS.page.loading}</LoadingLine> : null}
        {broken ? <span style={{ minWidth: 0 }}>{page.error.message ?? (page.error.network ? PLANS.dropped : PLANS.failed)}</span> : null}
        {broken ? <HubLink onPress={(event) => { pageOf(event.currentTarget).focus({ preventScroll: true }); onRetry(); }}>{PLANS.retry}</HubLink> : null}
      </div>
      {facts ? <SavedParts saved={facts.saved} /> : null}
      {story.length > 0 ? (
        <ul data-hub-plan-story="" style={{ listStyle: 'none', margin: 0, padding: '12px 0 0', borderTop: `1px solid ${HAIR}`, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13.5, lineHeight: 1.5, color: C.ink2 }}>
          {story.map((line, at) => <li key={`${at} ${line.text}`} style={{ overflowWrap: 'anywhere' }}>{line.day ? <><Label size={12.5} weight={600} style={{ color: C.ink }}>{formatHubMarketDate(line.day)}</Label>{' · '}</> : null}{line.text}</li>)}
        </ul>
      ) : null}
    </article>
  );
}
