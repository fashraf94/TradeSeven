// src/components/CommandCenter/sections/PlanPlayer.jsx
//
// The plan page, session 1 — THE CHART'S CARD AND "PLAY THE PATTERN" (the go of 23 Dec 2026). The play is on the plan's own chart: the bar
// under it plays, pauses and goes to a step; while it is open the two side cards give their place to the steps, and "Back to the plan"
// brings them back.
//
// WHAT IT IS GIVEN (`chart`, src/hooks/useHubPlans.js): null, and nothing is drawn (the picture is off, or the plan has none to ask for: the
// page is whole without it); `{ status: 'loading' }`; `{ status: 'error' }`, with Try again; `{ status: 'refused', code }`; or
// `{ status: 'ready', picture }`, the server's picture as it was sent.
//   - `pattern` decides whether there is a play, never `state`: a plan can be "nothing yet" and still play up to the step that failed.
//     With no pattern the server's own line stands where the bar would.
//   - Every step is the picture's: its number, its heading, its sentence, whether it holds. The steps are a list that can be read whether
//     or not anything has played; a step the play cannot reach says so itself. Each is said once to a screen reader as it lights.
//   - The labels ("Look only" and what goes with it) are on the card in every state but no picture at all.
//   - With reduced motion nothing travels: the play opens on its last moment, a step's button goes to that step, and the one button goes on
//     by a step at a time.
// `PlanTechnical` is the Technical tab (session 2), below: the same picture with every level on it, the list of them, and the pattern's steps.
// No timer, listener or observer; the frames are hub/usePlanPlay.js's.

import React, { useMemo, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ONBOARDING_GUIDE_ENABLED } from '../../../config/onboardingGuideFlags';
import { cssVar } from '../../../theme/cssTokens';
import { formatHubMarketDate } from '../hub/activityDates';
import { POINTS } from '../hub/guideModel';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR, HAIR_2, PHONE_TARGET, tint } from '../hub/hubStyle';
import { chartOf, drawnFor, levelsInOrder, placeOf } from '../hub/planChartModel';
import { playOf } from '../hub/planPlayModel';
import usePlanPlay from '../hub/usePlanPlay';
import { Card, HubButton, HubLink, Label, LoadingLine, Mono, useHubComposition } from '../HubParts';
import { PatternLine, PlayerOpen, Pointed } from './GuidePoints';
import PlanChart, { AverageNames, BesideFund, LevelsChart } from './PlanChart';
import { Unseen } from './PlanParts';

/** While the pattern runs, the page's head and its tabs step back. A style that goes when it stops; nothing travels. */
const QUIET_CSS = '[data-hub-plan-page]:has([data-hub-plan-running]) > :is(header, [data-hub-plan-tabs]) { opacity: 0.6; }';

/** The chart beside the cards while there is room for both, one under the other when there is not. */
const BESIDE = /* @__PURE__ */ Object.freeze({ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 14, minWidth: 0 });

/** The steps at rest: there for a screen reader, and not on screen. */
const UNSEEN = /* @__PURE__ */ Object.freeze({ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' });

/** What `chart` has to show: 'loading', 'error', 'words' (a line, no chart), 'chart', or null for nothing. */
function shownOf(chart) {
  if (chart?.status === 'loading' || chart?.status === 'error') return chart.status;
  if (chart?.status === 'refused') return Object.hasOwn(PLANS.chart.none, chart.code) ? 'words' : null;
  const picture = chart?.status === 'ready' ? chart.picture : null;
  if (!picture) return null;
  if (picture.state === 'not_available') return Object.hasOwn(PLANS.chart.none, picture.reason) ? 'words' : null;
  if (picture.candles?.days?.length > 0) return 'chart';
  return picture.line ? 'words' : null;
}

/** A level's name, its own `text`, and how far it is from the close, in the server's words. */
function Tile({ name, level, under, tone, seen }) {
  return (
    <div data-hub-plan-tile={!seen ? undefined : tone === 'pos' ? 'target' : 'stop'} style={{ flex: '0 1 200px', minWidth: 0, padding: '9px 14px 7px', borderRadius: 13, background: tint(tone === 'pos' ? 'emerald' : 'red', 0.09), border: `1px solid ${tint(tone === 'pos' ? 'emerald' : 'red', 0.3)}` }}>
      <span style={{ display: 'block', fontSize: 12.5, lineHeight: 1.3, color: C.ink2 }}>{name}</span>
      <Mono style={{ display: 'block', fontSize: 23, lineHeight: 1.25, fontWeight: 600, letterSpacing: '-0.02em', color: cssVar(tone) }}>{level.text}</Mono>
      <span data-hub-plan-tile-under={seen ? '' : undefined} style={{ display: 'block', minHeight: 17, fontSize: 12.5, lineHeight: '17px', color: C.ink2 }}>{under}</span>
    </div>
  );
}

const isSet = (level) => level?.value !== null && level?.value !== undefined;
/** A tile for each of the two there is, and beside them (under them on the phone, and where there is no room for a line of it) how the one compares with the other. */
function Tiles({ picture: { levels, tiles }, phone, seen = true }) {
  const ratio = tiles?.ratio ? <p data-hub-plan-ratio={seen ? '' : undefined} style={{ margin: phone ? '7px 0 0' : 0, minWidth: 0, flex: '1 1 150px', fontSize: 13.5, lineHeight: 1.45, color: C.ink, textWrap: 'pretty' }}>{tiles.ratio}</p> : null;
  return (
    <>
      <div data-hub-plan-tiles={seen ? '' : undefined} style={{ display: 'flex', alignItems: 'center', ...(phone ? { gap: 10 } : { flexWrap: 'wrap', gap: '8px 14px' }) }}>
        {isSet(levels.target) ? <Tile name={PLANS.chart.target} level={levels.target} under={tiles?.target} tone="pos" seen={seen} /> : null}
        {isSet(levels.stop) ? <Tile name={PLANS.chart.stop} level={levels.stop} under={tiles?.stop} tone="neg" seen={seen} /> : null}
        {phone ? null : ratio}
      </div>
      {phone ? ratio : null}
    </>
  );
}

const SIGNS = /* @__PURE__ */ Object.freeze({
  play: 'M8 5l12 7-12 7z',
  pause: 'M7 5h4v14H7zM13 5h4v14h-4z',
  again: 'M12 5V1.6L6.6 6 12 10.4V7.2a5.2 5.2 0 1 1-5.2 5.2H4.6A7.4 7.4 0 1 0 12 5z',
});

/** What the one button says and does now. "So far" is for a pattern that was not found whole. */
function buttonOf(player, picture) {
  const words = PLANS.chart;
  if (!player.open) return picture.state === 'found' ? ['play', words.play, words.playHint] : ['play', words.soFar, words.soFarHint];
  if (player.running) return ['pause', words.pause, words.pauseHint];
  return player.frame.ended ? ['again', words.again, words.againHint] : ['play', words.resume, words.pauseHint];
}

/** A step's number: full when it holds, in red when it does not, an outline when it is not known or not lit yet. */
function StepNumber({ step, reached, size = 26 }) {
  const full = reached && step.holds === true;
  const fails = reached && step.holds === false;
  const edge = full ? C.gold : fails ? C.neg : HAIR_2;
  return (
    <span aria-hidden="true" style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, lineHeight: 1,
      border: `2px ${reached && step.holds === null ? 'dashed' : 'solid'} ${reached && step.holds === null ? C.ink2 : edge}`, background: full ? C.gold : C.surface, color: full ? C.bg : reached ? C.ink : C.ink2,
    }}>{step.number}</span>
  );
}

/** The bar: the button, and the steps by their numbers. A step the play does not reach is a number and not a button. */
export function Bar({ picture, player, button }) {
  const [sign, words, hint] = buttonOf(player, picture);
  const { steps, through } = picture;
  const lit = player.frame?.lit ?? -1;
  return (
    <div data-hub-plan-bar="" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 22px', padding: 10, borderRadius: 18, border: `1px solid ${tint('gold', 0.36)}`, background: `linear-gradient(100deg, ${tint('gold', 0.18)}, ${tint('gold', 0.04)} 60%), ${C.surface}` }}>
      <button ref={button} type="button" onClick={player.press} data-hub-plan-play={sign} style={{
        appearance: 'none', font: 'inherit', cursor: 'pointer', flex: '1 0 268px', maxWidth: 340, display: 'flex', alignItems: 'center', gap: 13, minHeight: 60, padding: '0 20px 0 8px', borderRadius: 32, textAlign: 'left',
        border: '1px solid transparent', background: C.gold, color: C.bg, boxShadow: `0 6px 24px ${tint('gold', 0.24)}`,
      }}>
        <span aria-hidden="true" style={{ width: 44, height: 44, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.bg, color: C.gold }}>
          <svg width="22" height="22" viewBox="0 0 24 24" style={{ display: 'block' }}><path d={SIGNS[sign]} fill="currentColor" /></svg>
        </span>
        <span style={{ minWidth: 0 }}>
          <Label size={16} weight={700} style={{ display: 'block' }}>{words}</Label>
          <Label size={12.5} weight={500} style={{ display: 'block', marginTop: 2 }}>{hint}</Label>
        </span>
      </button>
      <div style={{ flex: '100 1 270px', minWidth: 0, position: 'relative', display: 'flex' }}>
        <span aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: '50%', height: 4, marginTop: -2, borderRadius: 2, background: HAIR_2 }}>
          <span data-hub-plan-fill="" style={{ display: 'block', height: '100%', borderRadius: 2, background: C.gold, width: `${(player.frame?.fill ?? 0) * 100}%` }} />
        </span>
        {steps.map((step, at) => {
          const number = <span style={{ position: 'relative', display: 'inline-flex', borderRadius: '50%', boxShadow: at === lit ? `0 0 0 5px ${tint('gold', 0.3)}` : undefined }}><StepNumber step={step} reached={at <= lit} size={30} /></span>;
          const place = { flex: '1 1 0', minWidth: 0, minHeight: PHONE_TARGET, display: 'flex', alignItems: 'center', justifyContent: 'center' };
          return at < through ? (
            <button key={step.number} type="button" onClick={() => player.seek(at)} aria-label={PLANS.chart.step(step.number, step.heading)} aria-current={at === lit ? 'step' : undefined} data-hub-plan-go={step.number} style={{ ...place, appearance: 'none', font: 'inherit', background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>{number}</button>
          ) : <span key={step.number} aria-hidden="true" data-hub-plan-not-reached={step.number} style={{ ...place, opacity: 0.55 }}>{number}</span>;
        })}
      </div>
    </div>
  );
}

/** Whether a step holds, in words; none for one that was not judged. */
const holdsWord = (step) => (step.holds === true ? PLANS.chart.holds : step.holds === false ? PLANS.chart.doesNotHold : null);

/** A step's own words: its heading, whether it holds, its sentence, and the stock beside its fund when it is about the two. Spans: it sits in a button too. */
function StepWords({ step, picture, row, tag, strong, on, beside }) {
  return (
    <span style={{ display: 'block', flex: 1, minWidth: 0 }}>
      <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '2px 10px' }}>
        <span style={{ minWidth: 0, fontSize: 14.5, fontWeight: 600, lineHeight: 1.35, color: strong ? C.ink : C.ink2 }}>{step.heading}</span>
        {tag ? <span data-hub-plan-holds={String(step.holds)} style={{ fontSize: 12, fontWeight: 600, color: step.holds ? C.gold : C.neg }}>{tag}</span> : null}
      </span>
      {step.line ? <span style={{ display: 'block', marginTop: 3, fontSize: 13.5, lineHeight: 1.5, color: on ? C.ink : C.ink2, overflowWrap: 'anywhere', textWrap: 'pretty' }}>{step.line}</span> : null}
      {beside && step.holds !== null && drawnFor(step.check).beside ? <BesideFund picture={picture} symbol={row.symbol} /> : null}
    </span>
  );
}

/** The steps, each with its own words. Read by a screen reader at rest; on screen beside the chart while the play is open. */
export function Steps({ picture, row, player }) {
  const lit = player.frame?.lit ?? -1;
  return (
    <ol data-hub-plan-steps="" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
      {picture.steps.map((step, at) => {
        const [on, reached] = [at === lit, at <= lit];
        // In the play a step says whether it holds from the moment it lights; at rest, for a screen reader, each one does.
        const tag = player.open && !reached ? null : holdsWord(step);
        return (
          <li key={step.number} data-hub-plan-step={step.number} data-hub-plan-step-lit={on ? '' : undefined} style={{ display: 'flex', gap: 11, padding: '9px 10px', borderRadius: 12, border: `1px solid ${on ? tint('gold', 0.42) : 'transparent'}`, background: on ? tint('gold', 0.09) : undefined }}>
            <StepNumber step={step} reached={reached} />
            <StepWords step={step} picture={picture} row={row} tag={tag} strong={reached} on={on} beside={player.open && reached} />
          </li>
        );
      })}
    </ol>
  );
}

function Note({ children, ...rest }) {
  return <p {...rest} style={{ margin: 0, fontSize: 12.5, lineHeight: 1.45, color: C.ink2, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{children}</p>;
}

/** The picture's own notes: the plan's date (while its mark is on the chart), a split, an open case. */
function Notes({ picture, row, due }) {
  const notes = [
    due && row.answerBy ? ['due', row.answerBy] : null,
    ...(picture.candles.splits ?? []).map((split) => [`split-${split.date}`, PLANS.chart.restated(formatHubMarketDate(split.date))]),
    picture.case?.foundOn ? ['case', PLANS.chart.found(formatHubMarketDate(picture.case.foundOn))] : null,
  ].filter(Boolean);
  return notes.map(([key, words]) => (
    <Note key={key} data-hub-plan-note={key}>
      {key === 'due' ? <span aria-hidden="true" style={{ display: 'inline-block', height: 12, borderLeft: `2px dashed ${C.neg}`, marginRight: 8, verticalAlign: '-1px' }} /> : null}
      {words}
    </Note>
  ));
}

function Labels({ labels }) {
  if (!(labels?.length > 0)) return null;
  return <p data-hub-plan-labels="" style={{ margin: 0, display: 'flex', flexWrap: 'wrap', gap: '2px 16px', fontSize: 12.5, fontWeight: 600, lineHeight: 1.45, color: C.ink2 }}>{labels.map((label) => <span key={label}>{label}</span>)}</p>;
}

/** The lit step over the chart: its number and its heading; on the phone its sentence too. The list beside it says the same to a screen reader. */
function LitStep({ step, phone, seen }) {
  return (
    <div aria-hidden="true" data-hub-plan-lit={seen ? step.number : undefined} style={{ display: 'flex', alignItems: phone ? 'flex-start' : 'center', gap: 13 }}>
      <StepNumber step={step} reached size={phone ? 32 : 40} />
      <div style={{ minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: phone ? 20 : 27, fontWeight: 700, lineHeight: 1.22, letterSpacing: '-0.02em', color: step.holds === true ? C.gold : C.ink, textWrap: 'balance' }}>{step.heading}</p>
        {!phone && step.holds === false ? <p style={{ margin: '2px 0 0', fontSize: 13.5, fontWeight: 600, lineHeight: 1.35, color: C.neg }}>{PLANS.chart.doesNotHold}</p> : null}
        {phone && step.line ? <p style={{ margin: '4px 0 0', fontSize: 13.5, lineHeight: 1.45, color: C.ink2, textWrap: 'pretty' }}>{step.line}</p> : null}
      </div>
    </div>
  );
}

/**
 * What stands over the chart. At rest, the tiles there are. In the play every step it reaches and those tiles all stand in one place, and at
 * most one of them is seen: the place is as tall as the tallest from the first moment to the last, at any width, so the chart stays still. A
 * tile that is not seen again (a stop alone) keeps its place too: without it the chart would go up as the play opens.
 */
export function OverTheChart({ picture, phone, open, lit, tiles }) {
  const some = isSet(picture.levels?.target) || isSet(picture.levels?.stop);
  if (!open) return <div data-hub-plan-top="">{some ? <Tiles picture={picture} phone={phone} /> : null}</div>;
  const place = (key, seen, what) => <div key={key} aria-hidden={seen ? undefined : 'true'} data-hub-plan-unseen={seen ? undefined : ''} style={{ gridArea: '1 / 1', minWidth: 0, visibility: seen ? undefined : 'hidden' }}>{what}</div>;
  return (
    <div data-hub-plan-top="" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)' }}>
      {picture.steps.slice(0, picture.through).map((step) => place(step.number, !tiles && step === lit, <LitStep step={step} phone={phone} seen={!tiles && step === lit} />))}
      {some ? place('tiles', tiles, <Tiles picture={picture} phone={phone} seen={tiles} />) : null}
    </div>
  );
}

/** The card with the chart on it. */
function ChartCard({ picture, row, player, button, plays, phone }) {
  const name = row.name || row.symbol;
  const chart = useMemo(() => chartOf(picture, { phone, playing: player.open }), [picture, phone, player.open]);
  const { frame } = player;
  const lit = frame && frame.lit >= 0 ? picture.steps[frame.lit] : null;
  const { stop, target } = picture.levels ?? {};
  const both = typeof stop?.value === 'number' && typeof target?.value === 'number';
  // The play ends on the stop and the target only when it holds both; else its last step stays.
  const tiles = Boolean(frame?.ended && both);
  return (
    <Card pad={phone ? 12 : 16} data-hub-plan-card="" data-hub-plan-running={player.running ? '' : undefined} style={{ flex: '1.9 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12, ...(phone ? { flexBasis: '100%' } : null), ...(player.open ? { border: `1px solid ${tint('gold', 0.42)}`, boxShadow: `0 0 44px ${tint('gold', 0.08)}` } : null) }}>
      {player.running ? <style>{QUIET_CSS}</style> : null}
      <p style={{ margin: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '2px 14px', fontSize: 13, lineHeight: 1.4, color: C.ink2 }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: C.ink, minWidth: 0, overflowWrap: 'anywhere' }}>{name}{row.name ? <> <Mono style={{ fontSize: 12.5, color: C.ink2 }}>{row.symbol}</Mono></> : null}</span>
        <span>{PLANS.chart.from(formatHubMarketDate(picture.night))}</span>
      </p>
      <OverTheChart picture={picture} phone={phone} open={player.open} lit={lit} tiles={tiles} />
      <PlanChart picture={picture} chart={chart} name={name} phone={phone} frame={frame} />
      {frame ? <AverageNames picture={picture} whole={frame.shown === picture.candles.days.length} /> : null}
      {ONBOARDING_GUIDE_ENABLED ? plays ? <Pointed at={POINTS.PATTERN}><Bar picture={picture} player={player} button={button} /></Pointed> : null : plays ? <Bar picture={picture} player={player} button={button} /> : null}
      {ONBOARDING_GUIDE_ENABLED ? picture.line ? <PatternLine plays={plays}><p data-hub-plan-line="" style={{ margin: 0, padding: '12px 14px', borderRadius: 12, border: `1px solid ${HAIR}`, background: C.raised, fontSize: 14, lineHeight: 1.5, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{picture.line}</p></PatternLine> : null : picture.line ? <p data-hub-plan-line="" style={{ margin: 0, padding: '12px 14px', borderRadius: 12, border: `1px solid ${HAIR}`, background: C.raised, fontSize: 14, lineHeight: 1.5, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{picture.line}</p> : null}
      <Notes picture={picture} row={row} due={chart.due !== null} />
      <Labels labels={picture.labels} />
    </Card>
  );
}

/** The chart, its player, and what stands beside them. */
function Playing({ picture, row, clock, children }) {
  const phone = useHubComposition() === 'phone';
  const reducedMotion = Boolean(useReducedMotion());
  const play = useMemo(() => playOf(picture), [picture]);
  const player = usePlanPlay(play, { reducedMotion, clock });
  const button = useRef(null);
  const lit = player.frame && player.frame.lit >= 0 ? picture.steps[player.frame.lit] : null;
  const same = picture.sameDayBreakout;
  const steps = play ? <><Steps picture={picture} row={row} player={player} />{same ? <Note data-hub-plan-same-day="">{same}</Note> : null}</> : null;
  return (
    <div data-hub-plan-stage={player.open ? 'play' : 'rest'} style={{ ...BESIDE, position: 'relative' }}>
      <ChartCard picture={picture} row={row} player={player} button={button} plays={play !== null} phone={phone} />
      <div style={{ flex: '1 1 290px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12, position: 'relative' }}>
        {player.open ? (
          <Card data-hub-plan-panel="" pad={12} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {ONBOARDING_GUIDE_ENABLED ? <>{steps}<PlayerOpen /></> : steps}
            <div><HubButton onPress={() => { player.close(); button.current?.focus({ preventScroll: true }); }} data-hub-plan-close="">{PLANS.chart.close}</HubButton></div>
          </Card>
        ) : <>{children}{steps ? <div style={UNSEEN}>{steps}</div> : null}</>}
      </div>
      {play ? <div role="status" data-hub-plan-said="" style={{ position: 'absolute' }}>{lit ? <Unseen>{PLANS.chart.step(lit.number, lit.heading)}{lit.line ? ` ${lit.line}` : null}</Unseen> : null}</div> : null}
    </div>
  );
}

/** A state with no chart to draw: one card with its line in it, where the chart would be. */
function InPlace({ chart, shown, onRetry }) {
  const { picture } = chart;
  const why = chart.status === 'refused' ? chart.code : picture?.state === 'not_available' ? picture.reason : null;
  return (
    <Card data-hub-plan-card="" style={{ flex: '1.9 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10 }}>
      <div role="status" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 12px', fontSize: 14.5, lineHeight: 1.5, color: C.ink }}>
        {shown === 'loading' ? <LoadingLine>{PLANS.chart.loading}</LoadingLine> : null}
        {shown === 'error' ? <><span>{PLANS.chart.failed}</span><HubLink onPress={(event) => { event.currentTarget.closest('[data-hub-plan-page]')?.focus({ preventScroll: true }); onRetry(); }}>{PLANS.retry}</HubLink></> : null}
        {shown === 'words' ? <span data-hub-plan-line="" style={{ textWrap: 'pretty' }}>{why ? PLANS.chart.none[why] : picture.line}</span> : null}
      </div>
      {shown === 'words' && !why ? <Labels labels={picture.labels} /> : null}
    </Card>
  );
}

/**
 * @param {object|null} p.chart     what there is to draw (see the header)
 * @param {Function}    p.onRetryChart  asks for a chart that failed once more
 * @param {object}      [p.clock]   a test's own clock for the play
 * @param {Array}       p.children  the side cards
 */
export default function PlanStage({ chart, onRetryChart, row, clock, children }) {
  const shown = shownOf(chart);
  if (shown === 'chart') return <Playing picture={chart.picture} row={row} clock={clock}>{children}</Playing>;
  return (
    <div data-hub-plan-stage={shown ?? 'none'} style={{ ...BESIDE, alignItems: 'stretch' }}>
      {shown === null ? null : <InPlace chart={chart} shown={shown} onRetry={onRetryChart} />}
      {shown === null ? React.Children.toArray(children).map((card) => <div key={card.key} style={{ flex: '1 1 290px', minWidth: 0, display: 'grid' }}>{card}</div>) : <div style={{ flex: '1 1 290px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>{children}</div>}
    </div>
  );
}

// ── the Technical tab ───────────────────────────────────────────────────────

/** A switch for one group of levels: a press takes the group off the chart, or puts it back. */
function Switch({ name, on, onPress, colors }) {
  return (
    <button type="button" aria-pressed={on} onClick={onPress} data-hub-plan-switch={name.key} data-hub-inset-focus="" style={{
      appearance: 'none', font: 'inherit', cursor: 'pointer', flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: PHONE_TARGET, padding: '0 13px', borderRadius: 11, whiteSpace: 'nowrap',
      border: `1px solid ${on ? HAIR_2 : HAIR}`, background: on ? C.raised : 'transparent', color: on ? C.ink : C.ink2,
    }}>
      <span aria-hidden="true" style={{ width: 14, height: 4, borderRadius: 2, background: `linear-gradient(90deg, ${colors[0]} 50%, ${colors[1]} 50%)`, opacity: on ? 1 : 0.35 }} />
      <Label size={12.5} weight={600}>{name.words}</Label>
    </button>
  );
}

/** Every level there is, from the highest to the lowest: its name, its own `text`, and what the server says beside it. */
function KeyLevels({ picture }) {
  const { levels, latest, plan, tiles, night } = picture;
  const words = PLANS.chart;
  const violet = cssVar('purple');
  const day = (date) => (date ? formatHubMarketDate(date) : null);
  const rows = {
    target: [words.target, levels.target, tiles?.target, C.pos],
    stop: [words.stop, levels.stop, tiles?.stop, C.neg],
    close: [words.lastClose, latest.close, day(night), C.ink],
    sma20: [words.average(20), latest.sma20, null, cssVar('teal-2')],
    sma50: [words.average(50), latest.sma50, null, C.gold],
    high20: [words.high(20), levels.high20, day(levels.high20.day), violet],
    low20: [words.low(20), levels.low20, day(levels.low20.day), violet],
    wrong: [plan?.wrongIf?.direction === 'rises' ? words.above : words.below, plan?.wrongIf, null, C.neg],
  };
  return (
    <Card data-hub-plan-key-levels="" style={{ minWidth: 0 }}>
      <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, lineHeight: 1.3, color: C.ink }}>{words.keyLevels}</h3>
      <p style={{ margin: '2px 0 8px', fontSize: 12.5, lineHeight: 1.45, color: C.ink2 }}>{words.keyLevelsAre}</p>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {levelsInOrder(picture).map((key) => {
          const [name, level, under, color] = rows[key];
          if (!level?.text) return null;
          return (
            <li key={key} data-hub-plan-key-level={key} style={{ display: 'flex', alignItems: 'center', gap: 11, minHeight: 46, padding: '5px 2px', borderTop: `1px solid ${HAIR}` }}>
              <span aria-hidden="true" style={{ alignSelf: 'stretch', width: 4, borderRadius: 2, flexShrink: 0, background: color }} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 14, fontWeight: 600, lineHeight: 1.35, color: C.ink }}>{name}</span>
                {under ? <span style={{ display: 'block', fontSize: 12.5, lineHeight: 1.4, color: C.ink2 }}>{under}</span> : null}
              </span>
              <Mono style={{ fontSize: 13.5, fontWeight: 600, color: C.ink }}>{level.text}</Mono>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** The pattern's steps. One with a day on the chart is a button that puts its ring there; a second press takes the ring off. */
function PatternCard({ picture, row, picked, onPick }) {
  const { steps, candles: { days } } = picture;
  const found = picture.state === 'found';
  return (
    <Card data-hub-plan-pattern="" style={{ flex: '1 1 290px', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <h3 style={{ margin: 0, minWidth: 0, fontSize: 16, fontWeight: 600, lineHeight: 1.35, color: C.ink, textWrap: 'balance', overflowWrap: 'anywhere' }}>{picture.title}</h3>
        {picture.answerWord ? <span data-hub-plan-answer="" style={{ flexShrink: 0, padding: '4px 11px', borderRadius: 9, fontSize: 12.5, fontWeight: 600, lineHeight: 1.4, border: '1px solid', borderColor: found ? C.gold : HAIR_2, background: found ? C.gold : 'transparent', color: found ? C.bg : C.ink }}>{picture.answerWord}</span> : null}
      </div>
      <ol data-hub-plan-pattern-steps="" style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {steps.map((step) => {
          const on = step.number === picked;
          const box = { boxSizing: 'border-box', width: '100%', display: 'flex', gap: 11, padding: '9px 10px', borderRadius: 12, textAlign: 'left', border: `1px solid ${on ? tint('gold', 0.42) : 'transparent'}`, background: on ? tint('gold', 0.09) : 'transparent' };
          const inside = <><StepNumber step={step} reached /><StepWords step={step} picture={picture} row={row} tag={holdsWord(step)} strong on={on} beside /></>;
          return (
            <li key={step.number} data-hub-plan-pattern-step={step.number}>
              {placeOf(days, step.day) >= 0 ? <button type="button" aria-pressed={on} onClick={() => onPick(on ? null : step.number)} data-hub-plan-pick={step.number} style={{ ...box, appearance: 'none', font: 'inherit', cursor: 'pointer', minHeight: PHONE_TARGET }}>{inside}</button> : <div style={box}>{inside}</div>}
            </li>
          );
        })}
      </ol>
      <div style={{ marginTop: 10 }}><Labels labels={picture.labels} /></div>
    </Card>
  );
}

/**
 * @param {object}   p.picture  one with days to draw
 * @param {object}   p.view     what the player made of the tab, kept by the tabs: `{ levels, averages, reach }`, which groups are on, and `step`,
 *                              the number of the step with the ring (null: none; not there: none chosen yet)
 * @param {Function} p.onView   sets it
 */
export function PlanTechnical({ picture, row, view, onView }) {
  const phone = useHubComposition() === 'phone';
  const chart = useMemo(() => chartOf(picture, { phone, technical: true }), [picture, phone]);
  // The step the play ends on has its ring at first, when it has a day on the chart; a step without one is never the picked one.
  const last = picture.pattern ? picture.steps[picture.through - 1] : null;
  const picked = view.step !== undefined ? view.step : last && placeOf(picture.candles.days, last.day) >= 0 ? last.number : null;
  const { levels } = picture;
  const has = (level) => typeof level?.value === 'number';
  const violet = cssVar('purple');
  const switches = [
    has(levels.stop) || has(levels.target) ? { key: 'levels', words: PLANS.chart.stopAndTarget, colors: [C.pos, C.neg] } : null,
    { key: 'averages', words: PLANS.chart.averages, colors: [cssVar('teal-2'), C.gold] },
    has(levels.high20) || has(levels.low20) ? { key: 'reach', words: PLANS.chart.highAndLow(20), colors: [violet, violet] } : null,
  ].filter(Boolean);
  const drawing = (
    <Card pad={phone ? 12 : 16} data-hub-plan-technical-chart="" style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div role="group" aria-label={PLANS.chart.keyLevels} style={{ display: 'flex', gap: 8, minWidth: 0, ...(phone ? { overflowX: 'auto', paddingBottom: 2 } : { flexWrap: 'wrap' }) }}>
        {switches.map((name) => <Switch key={name.key} name={name} colors={name.colors} on={view[name.key]} onPress={() => onView((was) => ({ ...was, [name.key]: !was[name.key] }))} />)}
      </div>
      <LevelsChart picture={picture} chart={chart} name={row.name || row.symbol} phone={phone} on={view} step={picture.steps.find((step) => step.number === picked) ?? null} />
    </Card>
  );
  const pattern = picture.pattern ? <PatternCard picture={picture} row={row} picked={picked} onPick={(step) => onView((was) => ({ ...was, step }))} /> : null;
  const list = <KeyLevels picture={picture} />;
  if (phone) return <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>{drawing}{pattern}{list}</div>;
  return (
    <div style={BESIDE}>
      <div style={{ flex: '1.9 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>{drawing}{list}</div>
      {pattern}
    </div>
  );
}
