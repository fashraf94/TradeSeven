// src/screens/HubBandTiming.jsx
//
// THE BAND TIMING PAGE (the portfolio hub's pulse slice, Amendment H PH-89; spec PH-15, Amendment G PH-77). Outside the hub: mounted
// only from App.jsx under `?hubBandTiming=1` while COMMAND_CENTER_PORTFOLIO_HUB_ENABLED is on, full screen, as the agent form lab is.
// The founder opens it on his phone; it decides whether the band's archetype figure may move on phones.
//
// WHO SEES IT: the address is given to the founder alone (the build's PR and report). The page itself draws the timing only for a player
// the Idea book's own read admits — the existing allowlist check (src/components/PracticeField/useIdeaBook.js, GET
// /api/practice-field/book: a book only for a player on the Practice Field's player list); everyone else reads that the page is not open
// on their account. No new route, no new read.
//
// WHAT IT DRAWS: the band as the phone's 390 shape draws it — the agent's figure (bare Shadow, drawn larger than its 116 px box by the
// book's archetype's fill and clipped to it, PH-86) and the book's archetype's figure in its armour at 116 px, BOTH LIVE (the question is
// whether the phone can draw two), the pulse (the hub's own sheet, copied and pinned equal: hubBandTimingPulse.js), the split bar's
// track for the pulse's ticks. Start runs 60 seconds on the AgentForm engine's own frame samples (the lab's source); then the page shows
// the average frames per second, the 95th-percentile frame time and PH-15's verdict (hubBandTimingVerdict.js), with the one line that
// carries it to the direction chat. The verdict becomes src/components/CommandCenter/hub/hubFlags.js BAND_ARCHETYPE_PHONE.

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import AgentForm from '../components/AgentForm/AgentForm';
import { formForArchetype } from '../components/AgentForm/agentFormSpec';
import { getAgentGrowth } from '../components/AgentForm/agentGrowth';
import { loadAgentFormEngine } from '../components/AgentForm/loadEngine';
import useIdeaBook from '../components/PracticeField/useIdeaBook';
import { useAuthIdentity } from '../services/authIdentity';
import { cssVar } from '../theme/cssTokens';
import { TIMING_FIGURE, timingAgentDrawSize, timingPulseCss, timingSheetCss } from './hubBandTimingPulse';
import { BOTH_MIN_SHARE, TIMING_RUN_MS, timingReading } from './hubBandTimingVerdict';

/** The page's words. */
export const TIMING_COPY = Object.freeze({
  title: 'Band timing',
  intro: 'Times the Command Center band on this phone: both figures moving, and the pulse, for 60 seconds. Keep the screen on and the phone still until it finishes.',
  signIn: 'Sign in, then open this page again.',
  checking: 'Checking your account…',
  closed: 'This page isn’t open on this account.',
  failed: 'Couldn’t check your account. Reload the page to try again.',
  reducedMotion: 'This phone asks for reduced motion, so the page draws the figures moving but no pulse, and the timing leaves the pulse out. For the full timing, turn Reduce Motion off, then reload.',
  noFigure: 'This book’s archetype has no figure to draw, so the two figures can’t be timed.',
  oneFigure: 'The run did not draw both figures in most of its frames (did a figure fail to load?). Time it again.',
  start: 'Start the 60-second timing',
  again: 'Time it again',
  running: (s) => `Timing… ${s} s left`,
  fps: (v) => `Average: ${v.toFixed(1)} frames a second`,
  p95: (v) => `95th-percentile frame time: ${v.toFixed(2)} ms`,
  late: (v) => `Late frames (over 50 ms apart): ${(v * 100).toFixed(1)}%`,
  verdict: { live: 'Verdict: live', half: 'Verdict: half rate', still: 'Verdict: still' },
  short: 'The run measured too little (was the screen off or the page in the background?). Time it again.',
  rule: 'PH-15’s rule: live at 55 frames a second or better with the 95th percentile at 8 ms or under; otherwise half rate at a steady 30 frames a second with 5% or fewer late; otherwise still.',
  paste: 'Paste this line to the direction chat:',
  line: (r) => `Band timing on the phone: ${r.fps.toFixed(1)} fps, p95 ${r.p95Ms.toFixed(2)} ms, late ${(r.lateShare * 100).toFixed(1)}%, ${(r.measuredMs / 1000).toFixed(0)} s → ${r.verdict}`,
});

const C = Object.freeze({ bg: cssVar('bg-dashboard'), surface: cssVar('bg-card'), ink: cssVar('ink'), ink2: cssVar('ink-2'), teal: cssVar('teal'), gold: cssVar('gold'), hair: 'rgba(var(--ft-scrim-rgb), 0.07)', hair2: 'rgba(var(--ft-scrim-rgb), 0.12)' });

/** The band, as the phone's 390 shape draws it, both figures live, with the pulse. */
function TimingBand({ codeId }) {
  const { coreStage, armorStage } = getAgentGrowth(null);
  const drawn = timingAgentDrawSize(codeId);
  const common = { mood: 'idle', coreStage, armorStage, allegiance: 'player', reducedMotion: false, bloom: 'css', batched: true, rate: 'live', paused: false, clip: true };
  const cell = { position: 'relative', justifySelf: 'center', width: TIMING_FIGURE, height: TIMING_FIGURE, display: 'flex', alignItems: 'center', justifyContent: 'center' };
  return (
    <>
      <style data-hub-band-timing-sheet="">{`${timingSheetCss(TIMING_FIGURE)}\n${timingPulseCss({ wide: false, beat: 'open', paused: false })}`}</style>
      <section data-hub-stage="timing" aria-label="The band, timed" style={{ isolation: 'isolate', borderRadius: 20, overflow: 'hidden', border: `1px solid ${C.hair}`, background: C.surface, padding: '10px 10px 0', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', columnGap: 10, rowGap: 6 }}>
        <div style={cell}>
          <div data-hub-agent-form="" style={{ width: drawn, height: drawn, flexShrink: 0 }}>
            <AgentForm archetype={undefined} size={drawn} {...common} label={null} />
          </div>
        </div>
        <div data-hub-band-figure="archetype" data-hub-band-figure-state="ambient" style={{ ...cell, display: 'block' }}>
          {codeId ? <AgentForm key={codeId} archetype={codeId} size={TIMING_FIGURE} {...common} label={null} /> : null}
        </div>
        <div data-hub-band-bar="" style={{ gridColumn: '1 / 3', display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: 44 }}>
          <span aria-hidden="true" style={{ display: 'flex', gap: 2, height: 6 }}>
            <span style={{ flex: '7 1 0', background: C.teal, borderRadius: 2 }} />
            <span style={{ flex: '1 1 0', background: C.hair2, borderRadius: 2 }} />
            <span style={{ flex: '2 1 0', background: C.gold, borderRadius: 2 }} />
          </span>
        </div>
        <span aria-hidden="true" data-hub-band-rail="agent"><i /></span>
        <span aria-hidden="true" data-hub-band-rail="archetype"><i /></span>
        <span aria-hidden="true" data-hub-band-tick="agent" />
        <span aria-hidden="true" data-hub-band-tick="archetype" />
        <span aria-hidden="true" data-hub-band-tick="bar-agent" />
        <span aria-hidden="true" data-hub-band-tick="bar-archetype" />
      </section>
    </>
  );
}

/** One run: 60 seconds of the engine's frame samples, then the reading. */
function useTimingRun() {
  const [run, setRun] = useState({ phase: 'ready', left: TIMING_RUN_MS / 1000, reading: null });
  const stopRef = useRef(null);
  useEffect(() => () => { if (stopRef.current) stopRef.current(); }, []);
  const start = () => {
    if (stopRef.current) stopRef.current();
    const samples = [];
    let live = true;
    let off = null;
    const began = Date.now();
    loadAgentFormEngine().then((mod) => { if (live) off = mod.getAgentFormEngine().onFrame((s) => { samples.push(s); }); }).catch(() => {});
    const tick = setInterval(() => setRun((r) => ({ ...r, left: Math.max(0, Math.ceil((TIMING_RUN_MS - (Date.now() - began)) / 1000)) })), 1000);
    const end = setTimeout(() => {
      stopRef.current();
      setRun({ phase: 'done', left: 0, reading: timingReading(samples) });
    }, TIMING_RUN_MS);
    stopRef.current = () => { live = false; if (off) off(); clearInterval(tick); clearTimeout(end); stopRef.current = null; };
    setRun({ phase: 'running', left: TIMING_RUN_MS / 1000, reading: null });
  };
  return { run, start };
}

function Reading({ reading }) {
  if (reading && reading.verdict === null && reading.bothShare !== null && reading.bothShare < BOTH_MIN_SHARE) return <p data-hub-band-timing-short="one" style={{ color: C.ink2 }}>{TIMING_COPY.oneFigure}</p>;
  if (!reading || reading.verdict === null) return <p data-hub-band-timing-short="" style={{ color: C.ink2 }}>{TIMING_COPY.short}</p>;
  return (
    <div data-hub-band-timing-reading={reading.verdict} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <p style={{ margin: 0 }}>{TIMING_COPY.fps(reading.fps)}</p>
      <p style={{ margin: 0 }}>{TIMING_COPY.p95(reading.p95Ms)}</p>
      <p style={{ margin: 0, color: C.ink2 }}>{TIMING_COPY.late(reading.lateShare)}</p>
      <p data-hub-band-timing-verdict="" style={{ margin: '6px 0 0', fontSize: 22, fontWeight: 700 }}>{TIMING_COPY.verdict[reading.verdict]}</p>
      <p style={{ margin: 0, color: C.ink2, fontSize: 13 }}>{TIMING_COPY.rule}</p>
      <p style={{ margin: '8px 0 0', color: C.ink2, fontSize: 13 }}>{TIMING_COPY.paste}</p>
      <p data-hub-band-timing-line="" style={{ margin: 0, fontFamily: 'ui-monospace, Menlo, Consolas, monospace', fontSize: 13, userSelect: 'all', overflowWrap: 'anywhere' }}>{TIMING_COPY.line(reading)}</p>
    </div>
  );
}

function Timing({ book }) {
  const reduced = !!useReducedMotion();
  const { run, start } = useTimingRun();
  const codeId = book && book.archetype && typeof book.archetype.codeId === 'string' ? book.archetype.codeId : null;
  // The question is whether the phone can draw two figures: with no figure for the book's archetype there is nothing to time.
  const drawable = formForArchetype(codeId) !== 'none';
  return (
    <>
      <TimingBand codeId={drawable ? codeId : null} />
      {reduced ? <p data-hub-band-timing-reduced="" style={{ color: C.ink2 }}>{TIMING_COPY.reducedMotion}</p> : null}
      {!drawable ? <p data-hub-band-timing-gate="no-figure">{TIMING_COPY.noFigure}</p> : run.phase === 'running' ? (
        <p data-hub-band-timing-running="" role="status" style={{ fontWeight: 600 }}>{TIMING_COPY.running(run.left)}</p>
      ) : (
        <button type="button" data-hub-band-timing-start="" onClick={start} style={{ minHeight: 48, borderRadius: 12, border: `1px solid ${C.teal}`, background: 'transparent', color: C.ink, fontSize: 16, fontWeight: 600, padding: '0 16px' }}>
          {run.phase === 'done' ? TIMING_COPY.again : TIMING_COPY.start}
        </button>
      )}
      {run.phase === 'done' ? <Reading reading={run.reading} /> : null}
    </>
  );
}

export default function HubBandTiming() {
  const identity = useAuthIdentity();
  const { read } = useIdeaBook({ enabled: true });
  const signedOut = identity?.resolved === true && typeof identity.uid !== 'string';
  let body;
  if (signedOut) body = <p data-hub-band-timing-gate="signed-out">{TIMING_COPY.signIn}</p>;
  else if (read.status === 'ready' && read.book) body = <Timing book={read.book} />;
  else if (read.status === 'off' || read.status === 'ready') body = <p data-hub-band-timing-gate="closed">{TIMING_COPY.closed}</p>;
  else if (read.status === 'error') body = <p data-hub-band-timing-gate="failed">{TIMING_COPY.failed}</p>;
  else body = <p data-hub-band-timing-gate="checking">{TIMING_COPY.checking}</p>;
  return (
    <main data-hub-band-timing="" style={{ position: 'relative', minHeight: '100dvh', background: C.bg, color: C.ink, padding: '16px 14px 40px', maxWidth: 390, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14, boxSizing: 'border-box' }}>
      <h1 style={{ margin: 0, fontSize: 22 }}>{TIMING_COPY.title}</h1>
      <p style={{ margin: 0, color: C.ink2, fontSize: 14 }}>{TIMING_COPY.intro}</p>
      {body}
    </main>
  );
}
