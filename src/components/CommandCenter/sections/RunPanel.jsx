// src/components/CommandCenter/sections/RunPanel.jsx
//
// The Plans tab, session 2 — THE RUN (the go of 23 Dec 2026, section 4): what the agents are doing with a direction, drawn only from the
// server's own run (hub/planRunModel.js). Nothing here moves on its own account:
//   - the agent's figure moves only while a step is running (`working`, from the run's loop); it rests when nothing moves the run, when
//     the connection is cut and once it is over. The equipped archetype stands beside it, still: it takes no part in a run of this build;
//   - a tick lights only when the server says its part is filled (hub/useRunTicks.js), one after another, and with reduced motion together;
//   - no percent, no bar and no countdown: no run's length is known;
//   - a finished plan's box moves to its row on the board (one `layoutId` for the two) once its last tick is lit, while the others go on.
// A direction that came to no plan can have found companies all the same: they stand under its line, and a tap on one puts it in the direction box.
// Every reason, count and result is the server's line, drawn as sent.
// No effect, timer, listener or observer.

import React, { use, useId } from 'react';
import { motion } from 'framer-motion';
import { motionToken } from '../../../theme/motion';
import AgentForm from '../../AgentForm/AgentForm';
import { getAgentGrowth } from '../../AgentForm/agentGrowth';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR, HAIR_2, tint } from '../hub/hubStyle';
import { PerGameLoadoutContext } from '../hub/perGameLoadoutContext';
import { pilotArchetypeOf } from '../hub/pilotBand';
import { stockOf } from '../hub/planBoardModel';
import { RUN_MARKS, runBoxesOf, runIsOver, runReadyOf } from '../hub/planRunModel';
import { Label } from '../HubParts';
import { PlansLine, Unseen, after, handsOn, lineCardStyle, pillStyle, planLayoutId, planLayoutOf, quoted } from './PlanParts';

/** One part's mark. The one lighting now tells `onLit` when its movement has ended, so the next can begin. */
export function Mark({ mark, lighting, tick, onLit, reducedMotion }) {
  const done = mark === RUN_MARKS.DONE;
  const edge = done ? C.teal : mark === RUN_MARKS.FAILED ? C.neg : C.ink3;
  return (
    <span aria-hidden="true" style={{ position: 'relative', width: 10, height: 10, borderRadius: '50%', flexShrink: 0, marginTop: 5, border: `1.5px solid ${edge}` }}>
      <motion.span
        initial={lighting ? { opacity: 0, scale: 0.3 } : false}
        animate={done ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.3 }}
        transition={motionToken('fade', { reducedMotion })}
        onAnimationComplete={lighting ? () => onLit(tick) : undefined}
        data-hub-plans-tick-fill={done ? '' : undefined}
        style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: C.teal, boxShadow: `0 0 10px ${tint('teal', 0.7)}` }}
      />
    </span>
  );
}

function RunBox({ box, onLit, reducedMotion }) {
  return (
    <motion.li
      layout={planLayoutOf(reducedMotion)}
      layoutId={planLayoutId(box.id, reducedMotion)}
      initial={reducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={motionToken('smooth', { reducedMotion })}
      data-hub-plans-run-box={box.id}
      data-hub-plans-run-box-state={box.failed ? 'not_finished' : box.finished ? 'finished' : 'running'}
      style={{ listStyle: 'none', minWidth: 0, borderRadius: 13, padding: '12px 14px 13px', background: box.finished ? tint('teal', 0.06) : 'transparent', border: `1px ${box.over ? 'solid' : 'dashed'} ${box.finished ? tint('teal', 0.6) : HAIR_2}` }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '0 8px', overflowWrap: 'anywhere' }}>
        <strong style={{ fontSize: 16, color: C.ink }}>{box.symbol}</strong>
        <span style={{ fontSize: 12.5, color: C.ink2 }}>{box.name}</span>
      </div>
      <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {box.parts.map(({ key, tick, mark, lighting }) => (
          <li key={key} data-hub-plans-tick={`${key}:${mark}`} style={{ display: 'flex', gap: 9, alignItems: 'flex-start', fontSize: 13, lineHeight: 1.5, color: mark === RUN_MARKS.DONE ? C.ink : C.ink2 }}>
            <Mark mark={mark} lighting={lighting} tick={tick} onLit={onLit} reducedMotion={reducedMotion} />
            <span>{PLANS.run.parts[key]}<Unseen>{`: ${PLANS.run.marks[mark]}`}</Unseen></span>
          </li>
        ))}
      </ul>
      {box.failed ? (
        <p data-hub-plans-run-box-line="" style={{ margin: '10px 0 0', fontSize: 13, lineHeight: 1.45, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' }}>
          <strong style={{ fontWeight: 600 }}>{PLANS.run.notFinished}</strong>
          {box.line ? <span style={{ display: 'block', color: C.ink2 }}>{box.line}</span> : null}
        </p>
      ) : null}
    </motion.li>
  );
}

/** The companies the server left out, each with its reason as sent. */
function LeftOut({ list }) {
  if (list.length === 0) return null;
  return (
    <ul data-hub-plans-left-out="" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13, lineHeight: 1.45, color: C.ink2 }}>
      {list.map((x) => <li key={`${x.symbol} ${x.name}`} style={{ overflowWrap: 'anywhere', textWrap: 'pretty' }}><strong style={{ color: C.ink, fontWeight: 600 }}>{x.name ?? x.symbol}</strong>{after(x.line)}</li>)}
    </ul>
  );
}

/** A company as the plan rows write it: its ticker, and its short name beside it when that is another word. */
function Company({ company }) {
  const short = stockOf(company);
  return <><strong style={{ fontWeight: 600, color: C.ink }}>{company.symbol}</strong>{short === company.symbol ? null : ` ${short}`}</>;
}

/** What a screen reader says for one: what stands on its button, word for word, and the whole name as the list has it. */
function spokenOf(company) {
  const short = stockOf(company);
  const whole = company.name.startsWith(short) ? company.name : `${short}, ${company.name}`;
  return short === company.symbol ? whole : `${company.symbol} ${whole}`;
}

/**
 * The companies the run found and made no plan for, under its line. While a direction can be given they are buttons, in the look of the offered
 * directions, and say the whole name to a screen reader. A tap hands one to `onName`, and starts nothing. With no `onName` they are plain text, and
 * no line asks for a pick.
 */
function Named({ list, onName, off }) {
  const over = useId();
  if (onName === null) {
    return (
      <ul data-hub-plans-named="text" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13, lineHeight: 1.45, color: C.ink2 }}>
        {list.map((company) => <li key={company.symbol}><Company company={company} /></li>)}
      </ul>
    );
  }
  return (
    <div ref={handsOn} role="group" aria-labelledby={over} data-hub-plans-named="buttons" style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
      <span id={over} style={{ fontSize: 13, color: C.ink2 }}>{list.length === 1 ? PLANS.run.pick.one : PLANS.run.pick.several}</span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {list.map((company) => (
          <button key={company.symbol} type="button" disabled={off} aria-label={spokenOf(company)} onClick={(event) => onName(company, event.currentTarget)} data-hub-plans-name={company.symbol} style={pillStyle({ off })}>
            <Label size={13} weight={500} style={{ overflowWrap: 'anywhere' }}><Company company={company} /></Label>
          </button>
        ))}
      </div>
    </div>
  );
}

function Boxes({ boxes, onLit, reducedMotion }) {
  if (boxes.length === 0) return null;
  return (
    <ul style={{ margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 190px), 1fr))', gap: 10, alignItems: 'start' }}>
      {boxes.map((box) => <RunBox key={box.id} box={box} onLit={onLit} reducedMotion={reducedMotion} />)}
    </ul>
  );
}

const FIGURE = 76;
/** The agent's figure moves at half its frame rate; the archetype's is drawn once. */
const HALF_RATE = 'half';
const STILL = 'still';

/** One of the two at work: the agent, moving only while a step runs; or the equipped archetype, still. */
function Figure({ working, archetype = null, paused, reducedMotion }) {
  const { coreStage, armorStage } = getAgentGrowth(null);
  const shared = { coreStage, armorStage, allegiance: 'player', size: FIGURE, reducedMotion, bloom: 'css', batched: true, clip: true };
  const agent = archetype === null;
  // One answer for the drawing and for its mark. A sheet over it stops it too.
  const moves = agent && working && !paused && !reducedMotion;
  return (
    <span aria-hidden="true" data-hub-plans-figure={agent ? 'agent' : 'archetype'} data-hub-plans-figure-moves={moves ? '' : undefined} style={{ width: FIGURE, height: FIGURE, flexShrink: 0, opacity: agent ? (working ? 1 : 0.6) : 0.4 }}>
      {agent
        ? <AgentForm {...shared} mood={working ? 'researching' : 'waiting'} rate={HALF_RATE} paused={!moves} />
        : <AgentForm {...shared} archetype={archetype.codeId} mood="idle" rate={STILL} />}
    </span>
  );
}

/**
 * The run in flight, or the last one that ended. `queue` and `lit` are the ticks' (hub/useRunTicks.js), held by the tab because the board
 * waits for them too. `onName(company, button)`: what a tap on a company the run found does, or null where one can do nothing.
 */
export default function RunPanel({ plans, queue, lit, paused = false, onName, reducedMotion }) {
  const { view, endOf, landed } = plans.read;
  const { run, rows } = view;
  const archetype = pilotArchetypeOf(use(PerGameLoadoutContext)?.agent);
  const over = runIsOver(run);
  const boxes = runBoxesOf(run, { queue, endOf, landed });
  // The result waits for the last tick: "3 plans are ready" is not said over a box still filling.
  const settled = over && queue.length === 0;
  const ready = settled ? runReadyOf(run, rows) : null;
  const result = settled ? run.message ?? (ready === null ? null : PLANS.run.ready(ready, run.direction)) : null;

  if (settled) {
    if (result === null && boxes.length === 0 && run.leftOut.length === 0) return null;
    if (run.named) {
      return (
        <section aria-label={PLANS.run.label} data-hub-plans-run={run.state} style={lineCardStyle({ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 })}>
          <div key="said" role="status" data-hub-plans-run-result="">{result}</div>
          <Named key={run.runId} list={run.named} onName={onName} off={plans.starting.busy} />
        </section>
      );
    }
    return (
      <section aria-label={PLANS.run.label} data-hub-plans-run={run.state} style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
        <div key="said" role="status">{result === null ? null : <PlansLine data-hub-plans-run-result="">{result}</PlansLine>}</div>
        <Boxes key="boxes" boxes={boxes} onLit={lit} reducedMotion={reducedMotion} />
        <LeftOut key="left" list={run.leftOut} />
      </section>
    );
  }
  // The three keyed parts are the same ones in both drawings, so a box that stays does not come in again, and the region that says how the
  // run ended was there before its words were. A run over whose ticks are still lighting is drawn as its last step, and says how it ended once they are lit.
  const stage = PLANS.run.stages[run.state] ?? PLANS.run.stages.filling;
  const message = over ? null : run.message;
  const { working, waits } = plans.run;
  return (
    <section aria-label={PLANS.run.label} data-hub-plans-run={run.state} style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0, borderRadius: 18, border: `1px solid ${HAIR}`, background: `radial-gradient(ellipse at 6% 12%, ${tint('teal', 0.12)}, transparent 46%), ${C.surface}`, padding: '14px 14px 15px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Figure working={working} paused={paused} reducedMotion={reducedMotion} />
        <div style={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
          <div role="status" data-hub-plans-stage="" style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1.35, color: C.ink, textWrap: 'balance' }}>{stage}</div>
          <div data-hub-plans-run-direction="" style={{ marginTop: 3, fontSize: 13.5, lineHeight: 1.45, color: C.ink2, textWrap: 'balance', overflowWrap: 'anywhere' }}>{quoted(run.direction)}</div>
        </div>
        {archetype ? <Figure archetype={archetype} reducedMotion={reducedMotion} /> : null}
      </div>
      <div key="said" role="status" data-hub-plans-run-message={message ? '' : undefined} style={message ? { fontSize: 14, lineHeight: 1.5, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' } : { position: 'absolute' }}>{message}</div>
      <Boxes key="boxes" boxes={boxes} onLit={lit} reducedMotion={reducedMotion} />
      <LeftOut key="left" list={run.leftOut} />
      {working || waits ? (
        <p data-hub-plans-run-wait="" style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: C.ink2, textWrap: 'pretty' }}>
          {PLANS.run.minutes} {run.finishesAlone ? PLANS.run.leave : PLANS.run.stay}
        </p>
      ) : null}
    </section>
  );
}
