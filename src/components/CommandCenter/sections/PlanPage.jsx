// src/components/CommandCenter/sections/PlanPage.jsx
//
// The Plans tab, session 2 — ONE PLAN'S OWN PAGE, the holding page (the go of 23 Dec 2026, section 4): its saved facts, from the reads the
// server already has, and Follow or Stop. The plan page's own task fills it; its place, its way in and its way back stay.
//   - It takes the panel's place, and on the wide compositions the whole width: the side column goes under it (FULL_WIDTH_CSS, a style that
//     goes with the page). Nothing is unmounted, and Deploy stays on the page.
//   - THE CHART (the plan page's own task, the go of 23 Dec 2026) is `chart`, and sections/PlanPlayer.jsx says what it can be. Null is a finished
//     page: what could go wrong and Confidence stand side by side, and nothing says a chart is missing.
//   - THE TABS (its session 2) come with the plan's facts: Why, Technical, Risks, Evidence, Dates. Each shows only what the server sent and works
//     out no number; one with nothing to show is not drawn. Only the one that is open is on the page. The plan's story stands under them
//     whichever is open: it is where Follow and Stop say what they did.
//   - The facts are the server's: the row's, and the parts of the research, each only when it is filled. No price, no code. A source is
//     a link the player may open; only a web address is one (src/services/directionPlansService.js linkOf).
//   - Follow and Stop are taps and nothing else. What the server refuses (at five plans; a plan changed elsewhere) is its own line, and the
//     page then shows the plan as the server says it is.
//   - STOP ASKS FIRST (the founder's ruling of 23 Dec 2026): a stopped plan is never offered again. The first press sends nothing and opens
//     one step in the control's own place: what a stop means, where Stop was and as tall, so a second tap there does nothing; then "Keep following",
//     and the "Stop following" that does it. The step goes once it is answered, whatever the answer.
//   - IT OPENS WITH THE IDEA IN PLAIN WORDS (plain plan ideas, Part A; the go of 27 Dec 2026): one sentence, whole, made here from the row's
//     facts and the approved words (hub/planBoardModel.js openingOf). What the company sells stands under it, smaller, when the server sent it.
//   - "Nothing has been bought" is on it always, and beside a level what confidence is not.
//   - THE WAY BACK says where it leads: to Monitoring from a plan the player follows or has followed, to the board from any other.
//     sections/PlansTab.jsx goes there by the same test of the page's kind.
// Opened by a tap it takes the focus at its top; closed, the row takes it back (both given by sections/PlansTab.jsx). A control that goes as
// it is pressed hands the focus to the page, never to the control that comes in its place: Follow becomes Stop, and a stop is for good. The
// one exception is the step itself: "Keep following" takes the focus as it opens.
// No effect, timer, listener or observer.

import React, { useId, useRef, useState } from 'react';
import { ONBOARDING_GUIDE_ENABLED } from '../../../config/onboardingGuideFlags';
import { formatHubMarketDate } from '../hub/activityDates';
import { rovingIndex } from '../hub/composition';
import { POINTS } from '../hub/guideModel';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR, HAIR_2, PHONE_TARGET } from '../hub/hubStyle';
import { BOARD_HALVES, openingOf } from '../hub/planBoardModel';
import { Card, HubButton, HubLink, Icon, Label, LoadingLine, Mono, useHubComposition } from '../HubParts';
import { Pointed } from './GuidePoints';
import { EvidenceWords, Unseen, joined, quoted } from './PlanParts';
import PlanStage, { PlanTechnical } from './PlanPlayer';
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

function Part({ name, title = PLANS.run.parts[name], plain = false, children }) {
  return (
    <Card data-hub-plan-part={name} data-hub-plan-plain={plain ? '' : undefined} style={{ minWidth: 0 }}>
      <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: C.ink2 }}>{title}</h3>
      <div style={{ marginTop: 5, fontSize: 14.5, lineHeight: 1.5, color: C.ink, overflowWrap: 'anywhere', textWrap: 'pretty' }}>{children}</div>
    </Card>
  );
}

const small = { margin: '6px 0 0', fontSize: 12.5, lineHeight: 1.45 };

/** Where a line comes from and its day, each only when it is there. */
function From({ link = null, day }) {
  if (!link && !day) return null;
  return (
    <p style={{ ...small, color: C.ink2 }}>
      {link ? <a href={link} {...OUTSIDE} style={{ color: C.teal, fontWeight: 600 }}>{siteOf(link)}</a> : null}
      {link && day ? ' · ' : null}
      {day ? formatHubMarketDate(day) : null}
    </p>
  );
}

/** Companies, each with its line. */
function Companies({ list }) {
  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 7 }}>
      {list.map(({ symbol, name, line }) => (
        <li key={`${symbol} ${name}`}>
          <strong style={{ fontWeight: 600 }}>{name}</strong> <Mono style={{ fontSize: 12, color: C.ink2 }}>{symbol}</Mono>
          {line ? <span style={{ display: 'block', fontSize: 13, color: C.ink2 }}>{line}</span> : null}
        </li>
      ))}
    </ul>
  );
}

const CARDS = /* @__PURE__ */ Object.freeze({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: 12, alignItems: 'start' });

/**
 * Why: the question, what has to be true (only when a source showed it), what each company sells, the dated fact, the related companies. The
 * question is the plain one, alone, when the server sent one (plain plan ideas, Part B, dark behind the server's switch); else as it was saved.
 */
function whyOf({ facts: { plain, saved: { question, isTrue, sells, fact, peers } } }) {
  if (!question && !isTrue && sells.length === 0 && !fact && peers.length === 0) return null;
  const asked = plain?.question?.line ?? null;
  return (
    <div data-hub-plan-saved="" style={CARDS}>
      {question ? <Part name="question" plain={asked !== null}>{asked ?? question}</Part> : null}
      {isTrue ? <Part name="isTrue" title={PLANS.page.whatIsTrue}>{isTrue.text}<From day={isTrue.day} /></Part> : null}
      {sells.length > 0 ? <Part name="sells" title={PLANS.page.whatItSells}><Companies list={sells.map((c) => ({ ...c, line: c.sells }))} /></Part> : null}
      {fact ? <Part name="fact">{fact.text}<From link={fact.link} day={fact.day} /></Part> : null}
      {peers.length > 0 ? <Part name="peers"><Companies list={peers.map((c) => ({ ...c, line: c.why }))} /></Part> : null}
    </div>
  );
}

/** Technical: only with a chart to draw. */
const technicalOf = ({ picture, row, view, onView }) => (picture ? <PlanTechnical picture={picture} row={row} view={view} onView={onView} /> : null);

/** Risks: what would end the idea, and how much the stock usually moves. */
function risksOf({ facts: { plain, saved: { wrongIf } }, row: { risk }, picture }) {
  if (!wrongIf && !risk) return null;
  return (
    <div style={CARDS}>
      {wrongIf ? <RiskCard wrongIf={wrongIf} plain={plain?.test?.clause} report={picture?.plan?.nextReport} inTab /> : null}
      {risk ? (
        <Card data-hub-plan-risk="moves" style={{ minWidth: 0 }}>
          <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: C.ink2 }}>{PLANS.board.sorts.risk}</h3>
          <div style={{ marginTop: 5, fontSize: 14.5, lineHeight: 1.5, color: C.ink }}>{joined(risk.word, risk.usualMove)}</div>
          <p style={{ ...small, color: C.ink2, textWrap: 'pretty' }}>{PLANS.board.risk}</p>
        </Card>
      ) : null}
    </div>
  );
}

/** Evidence: how much there is, in the server's words, with what that is not; and the sources themselves. */
function evidenceOf({ facts: { sources }, row }) {
  if (!row.evidence && sources.length === 0) return null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {row.evidence ? <div data-hub-plan-evidence-level=""><EvidenceWords row={row} /><p style={{ ...small, margin: '3px 0 0', color: C.ink2, textWrap: 'pretty' }}>{PLANS.board.confidence}</p></div> : null}
      {sources.length > 0 ? (
        <section>
          <h3 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 600, color: C.ink }}>{PLANS.page.sources}</h3>
          <ul data-hub-plan-sources="" style={{ ...CARDS, listStyle: 'none', margin: 0, padding: 0 }}>
            {sources.map((source, at) => (
              <li key={`${at} ${source.link}`} data-hub-plan-source="" style={{ minWidth: 0 }}>
                <Card pad={14} style={{ fontSize: 14, lineHeight: 1.5, color: C.ink, overflowWrap: 'anywhere', textWrap: 'pretty' }}>{source.text}<From link={source.link} day={source.day} /></Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

/** Dates: the ones the server sent, the soonest first; one without its day comes last. */
function datesOf({ facts: { saved: { nextCheck, wrongIf } }, picture }) {
  const { wrongIfDate, nextReport } = picture?.plan ?? {};
  const dates = [
    nextCheck ? { key: 'nextCheck', day: nextCheck.day, name: PLANS.run.parts.nextCheck, line: nextCheck.what } : null,
    wrongIfDate?.date && wrongIf ? { key: 'wrongIf', day: wrongIfDate.date, name: PLANS.chart.risk, line: wrongIf } : null,
    nextReport?.date && nextReport.symbol ? { key: 'report', day: nextReport.date, name: null, line: PLANS.chart.reports(nextReport.symbol, formatHubMarketDate(nextReport.date)) } : null,
  ].filter(Boolean);
  if (dates.length === 0) return null;
  const placeOf = ({ day }) => day ?? 'no day';
  dates.sort((a, b) => (placeOf(a) < placeOf(b) ? -1 : placeOf(a) > placeOf(b) ? 1 : 0));
  return (
    <ol data-hub-plan-dates="" style={{ ...CARDS, listStyle: 'none', margin: 0, padding: 0, gap: '18px 12px' }}>
      {dates.map(({ key, day, name, line }) => (
        <li key={key} data-hub-plan-date={key} style={{ minWidth: 0, paddingTop: 12, borderTop: `2px solid ${HAIR_2}` }}>
          {day ? <Mono style={{ display: 'block', fontSize: 13.5, fontWeight: 600, lineHeight: 1.4, color: C.teal }}>{formatHubMarketDate(day)}</Mono> : null}
          {name ? <span style={{ display: 'block', marginTop: 3, fontSize: 13, fontWeight: 600, lineHeight: 1.4, color: C.ink2 }}>{name}</span> : null}
          {line ? <span style={{ display: 'block', marginTop: 3, fontSize: 14.5, lineHeight: 1.5, color: C.ink, overflowWrap: 'anywhere', textWrap: 'pretty' }}>{line}</span> : null}
        </li>
      ))}
    </ol>
  );
}

/**
 * The tabs under the chart. Which there are comes from what each holds, and the open one is kept by its name, also the one that was open at
 * first: a tab that comes later (the chart's) moves nobody, and one that goes leaves the first in its place. What the player switched in the
 * Technical tab is kept here, so it is as they left it when they come back.
 */
function PlanTabs({ facts, row, picture }) {
  const id = useId();
  const phone = useHubComposition() === 'phone';
  const refs = useRef([]);
  const [view, onView] = useState({ levels: true, averages: true, reach: true });
  const given = { facts, row, picture, view, onView };
  const tabs = [['why', whyOf(given)], ['technical', technicalOf(given)], ['risks', risksOf(given)], ['evidence', evidenceOf(given)], ['dates', datesOf(given)]].filter(([, holds]) => holds !== null);
  const [picked, setPicked] = useState(tabs[0]?.[0]);
  if (tabs.length === 0) return null;
  const at = Math.max(0, tabs.findIndex(([key]) => key === picked));
  const [open, holds] = tabs[at];
  const onKeyDown = (event) => {
    // A modified arrow is the browser's own (Alt+Left is Back), as on the hub's tabs.
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const next = rovingIndex(event.key, at, tabs.length);
    if (next === null) return;
    event.preventDefault();
    setPicked(tabs[next][0]);
    refs.current[next]?.focus();
  };
  return (
    <section data-hub-plan-tabs="" style={{ minWidth: 0 }}>
      <div role="tablist" aria-label={joined(row.name, row.symbol)} onKeyDown={onKeyDown} style={{ display: 'flex', gap: phone ? 0 : 4, justifyContent: phone ? 'space-between' : 'flex-start', borderBottom: `1px solid ${HAIR}` }}>
        {tabs.map(([key], i) => (
          <button
            key={key} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" id={`${id}-${key}`} aria-selected={i === at} aria-controls={`${id}-panel`} tabIndex={i === at ? 0 : -1}
            onClick={() => setPicked(key)} data-hub-plan-tab={key}
            style={{ appearance: 'none', font: 'inherit', background: 'transparent', border: 'none', cursor: 'pointer', position: 'relative', minHeight: 46, padding: phone ? '0 7px' : '0 15px', borderRadius: 8, whiteSpace: 'nowrap', color: i === at ? C.ink : C.ink2 }}
          >
            <Label size={phone ? 13 : 14} weight={600}>{PLANS.page.tabs[key]}</Label>
            {i === at ? <span aria-hidden="true" style={{ position: 'absolute', left: phone ? 4 : 8, right: phone ? 4 : 8, bottom: -1, height: 3, borderRadius: 2, background: C.teal }} /> : null}
          </button>
        ))}
      </div>
      <div role="tabpanel" tabIndex={0} id={`${id}-panel`} aria-labelledby={`${id}-${open}`} data-hub-plan-tab-panel={open} style={{ paddingTop: 16, minWidth: 0 }}>{holds}</div>
    </section>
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
  // The plan's test in plain words, when the server sent one: the card shows it, with the exact test under it.
  const plainTest = facts?.plain?.test?.clause;
  // The chart's own picture, when it holds days to draw: the Technical tab, and the dates only it knows.
  const picture = chart?.status === 'ready' && chart.picture?.candles?.days?.length > 0 ? chart.picture : null;
  // How long to follow the plan, with the sentence only this page adds behind it; then its risk; then the next check, once. An ended plan is
  // sent no time span and no next check, so it says neither. The note under the chart still reads `answerBy` (PlanPlayer.jsx).
  // THE ROW IS THE TAB'S LAST READ, and this page's own read can be newer: right after "Stop", or when the plan ended since the tab was read,
  // the row still holds the time span and the next check of a plan that has ended. The page's own read then says so (`following` false), and
  // neither is drawn (the review of 30 Dec 2026, C-1). Only then: a page whose own read is still on its way, or failed, keeps both.
  const over = page.kind === BOARD_HALVES.FOLLOWED && facts?.following === false;
  const lines = [over ? null : [row.span?.words, row.span?.why].filter(Boolean).join(' '), joined(row.risk?.word, row.risk?.usualMove), over ? null : row.checkLine, row.health?.words].filter(Boolean);
  // The top line: the sentence the plan opens with, whole, and under it, smaller, what the company sells, only when the server sent that very
  // line. A plan that has no opening (from a company or a ticker alone) keeps its line as it was, and its quoted words under it.
  const opening = openingOf(row);
  const top = opening ? opening.whole : row.idea;
  const sells = opening ? row.sells : null;
  const idea = top ? (
    <>
      <p data-hub-plan-opening={opening ? opening.kind : undefined} style={{ margin: '5px 0 0', fontSize: 15.5, lineHeight: 1.5, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{top}</p>
      {sells ? <p data-hub-plan-sells="" style={{ ...small, fontSize: 13.5, color: C.ink2, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{sells}</p> : null}
    </>
  ) : null;
  return (
    <article ref={arrive} tabIndex={-1} aria-label={row.name ? `${row.name}, ${row.symbol}` : row.symbol} data-hub-plan-page={page.kind} style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0, scrollMarginTop: 64 }}>
      <style data-hub-plan-wide="">{FULL_WIDTH_CSS}</style>
      <div>
        <HubButton kind="ghost" small onPress={onBack} data-hub-plan-back="" style={{ padding: '0 8px 0 0' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="chevR" size={15} style={{ transform: 'scaleX(-1)' }} />{page.kind === BOARD_HALVES.FOLLOWED ? PLANS.page.backToMonitoring : PLANS.page.back}</span>
        </HubButton>
      </div>
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px 28px' }}>
        <div style={{ flex: '1 1 300px', minWidth: 0 }}>
          <h2 style={{ margin: 0, fontSize: 25, lineHeight: 1.25, letterSpacing: '-0.02em', color: C.ink, overflowWrap: 'anywhere' }}>{row.name} <Mono style={{ fontSize: 14, fontWeight: 600, letterSpacing: 0, color: C.ink2 }}>{row.symbol}</Mono></h2>
          {row.ended ? <p data-hub-plan-ended="" style={{ margin: '5px 0 0', fontSize: 14, fontWeight: 600, color: C.ink }}>{row.ended}</p> : null}
          {ONBOARDING_GUIDE_ENABLED ? idea ? <Pointed at={POINTS.IDEA} line>{idea}</Pointed> : null : idea}
          {/* The player's own thought, only when they gave one. The direction under it is what the research was given, and never stands in for it. */}
          {row.startedFrom ? <p data-hub-plan-started-from="" style={{ ...small, color: C.ink2, overflowWrap: 'anywhere' }}>{PLANS.page.startedFrom[row.startedFrom.place](row.startedFrom.thought)}</p> : null}
          {/* Left out under an opening: a typed one holds these words, and an offered direction's are not the player's own. */}
          {row.direction && !opening ? <p style={{ ...small, color: C.ink2, overflowWrap: 'anywhere' }}>{quoted(row.direction)}</p> : null}
          {lines.length > 0 ? <p data-hub-plan-page-facts="" style={{ ...small, display: 'flex', flexWrap: 'wrap', gap: '2px 18px', fontSize: 13.5, color: C.ink2 }}>{lines.map((line) => <span key={line}>{line}</span>)}</p> : null}
        </div>
        {ONBOARDING_GUIDE_ENABLED ? <Pointed at={POINTS.FOLLOW} control end><PlanAction page={page} onFollow={onFollow} onStop={onStop} /></Pointed> : <PlanAction page={page} onFollow={onFollow} onStop={onStop} />}
      </header>
      <PlanStage chart={chart} onRetryChart={onRetryChart} row={row} clock={clock}>
        {ONBOARDING_GUIDE_ENABLED ? wrongIf ? <Pointed at={POINTS.WRONG} end><RiskCard wrongIf={wrongIf} plain={plainTest} report={chart?.picture?.plan?.nextReport} /></Pointed> : null : wrongIf ? <RiskCard wrongIf={wrongIf} plain={plainTest} report={chart?.picture?.plan?.nextReport} /> : null}
        <ConfidenceCard row={row} />
      </PlanStage>
      <p data-hub-plans-nothing-bought="" style={{ margin: 0, fontSize: 14, fontWeight: 600, color: C.ink }}>{PLANS.nothingBought}</p>
      {/* Always in the page, so a screen reader hears its line when it comes. */}
      <div role="status" data-hub-plan-error={broken ? '' : undefined} style={page.status === 'ready' ? { position: 'absolute' } : { display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4, fontSize: 14, lineHeight: 1.45, color: C.ink }}>
        {page.status === 'loading' ? <LoadingLine>{PLANS.page.loading}</LoadingLine> : null}
        {broken ? <span style={{ minWidth: 0 }}>{page.error.message ?? (page.error.network ? PLANS.dropped : PLANS.failed)}</span> : null}
        {broken ? <HubLink onPress={(event) => { pageOf(event.currentTarget).focus({ preventScroll: true }); onRetry(); }}>{PLANS.retry}</HubLink> : null}
      </div>
      {facts ? <PlanTabs key={page.opened} facts={facts} row={row} picture={picture} /> : null}
      {story.length > 0 ? (
        <ul data-hub-plan-story="" style={{ listStyle: 'none', margin: 0, padding: '12px 0 0', borderTop: `1px solid ${HAIR}`, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13.5, lineHeight: 1.5, color: C.ink2 }}>
          {story.map((line, at) => <li key={`${at} ${line.text}`} style={{ overflowWrap: 'anywhere' }}>{line.day ? <><Label size={12.5} weight={600} style={{ color: C.ink }}>{formatHubMarketDate(line.day)}</Label>{' · '}</> : null}{line.text}</li>)}
        </ul>
      ) : null}
    </article>
  );
}
