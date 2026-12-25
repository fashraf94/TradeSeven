// src/components/CommandCenter/sections/GuideExample.jsx
//
// The onboarding guide — THE EXAMPLE: the pattern the player's archetype waits for, played on made-up prices (the approved words W1 to W4).
//   - IT SAYS WHAT IT IS, wherever it is shown: "Example" stands over it and "These prices are made up." under its title. It never says "From
//     the close on", it has no date and no real stock, and nothing is asked of the server for it (hub/guideExamples.js).
//   - THE PLAY IS THE PLAN PAGE'S OWN: its steps, its bar, its chart and its one clock (sections/PlanPlayer.jsx, hub/usePlanPlay.js), so what a
//     player learns here is what they will see there. With reduced motion it opens on its last moment, as there.
//   - TWO PLACES: during the wait, where the run is made small and stands over it (`GuideRunBar`), and in a sheet over a plan with nothing to
//     play. The example is open exactly while its player is.
// THE SMALL RUN lights the same ticks as the big one, one after another: the tab waits for them before it moves a finished plan to the board
// (hub/useRunTicks.js), so they may not stop because the run is drawn small.
// No effect, timer, listener or observer.

import React, { useId, useMemo } from 'react';
import { EXAMPLE_AVERAGE, exampleOf } from '../hub/guideExamples';
import { GUIDE_COPY as GUIDE } from '../hub/guideCopy';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, tint } from '../hub/hubStyle';
import { chartOf } from '../hub/planChartModel';
import { playOf } from '../hub/planPlayModel';
import { runBoxesOf, runIsOver, runReadyOf } from '../hub/planRunModel';
import usePlanPlay from '../hub/usePlanPlay';
import { Card, HubButton, Tag, useHubComposition } from '../HubParts';
import HubSheet from '../HubSheet';
import { GuideFigure, GuideHead } from './GuideParts';
import PlanChart, { AverageNames } from './PlanChart';
import { Unseen } from './PlanParts';
import { Bar, OverTheChart, Steps } from './PlanPlayer';
import { Mark } from './RunPanel';

/** The example of an archetype and its player. No picture for one without a pattern, and then its player never opens. */
export function useExample(codeId, reducedMotion) {
  const picture = useMemo(() => exampleOf(codeId), [codeId]);
  const play = useMemo(() => playOf(picture), [picture]);
  return { picture, player: usePlanPlay(play, { reducedMotion }) };
}

/** The run stays under the phone's own tab row (BookLayout.jsx: 4 + 46 + 1 px, layer 3) while the example is read below it. */
const UNDER_TABS = /* @__PURE__ */ Object.freeze({ position: 'sticky', top: 51, zIndex: 2 });

/** What it looks for, and that the prices are made up. */
const leadOf = (archetype) => GUIDE.example.lead[archetype.codeId](EXAMPLE_AVERAGE);

/** The chart with its bar, and the steps beside it or under it. Drawn only while the player is open. */
function Stage({ picture, player, phone }) {
  const chart = useMemo(() => chartOf(picture, { phone, playing: true }), [picture, phone]);
  const { frame } = player;
  const lit = frame.lit >= 0 ? picture.steps[frame.lit] : null;
  const name = GUIDE.example.stock;
  return (
    <div style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 14, minWidth: 0 }}>
      <Card pad={phone ? 12 : 16} data-hub-guide-example-chart="" style={{ flex: '1.9 1 480px', ...(phone ? { flexBasis: '100%' } : null), minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12, border: `1px solid ${tint('gold', 0.42)}`, boxShadow: `0 0 44px ${tint('gold', 0.08)}` }}>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 600, lineHeight: 1.4, color: C.ink }}>{name}</p>
        <OverTheChart picture={picture} phone={phone} open lit={lit} tiles={frame.ended} />
        <PlanChart picture={picture} chart={chart} name={name} phone={phone} frame={frame} />
        <AverageNames picture={picture} whole={frame.shown === picture.candles.days.length} />
        <Bar picture={picture} player={player} />
      </Card>
      <Card pad={12} data-hub-guide-example-steps="" style={{ flex: '1 1 280px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Steps picture={picture} row={{ name, symbol: name }} player={player} />
        <p data-hub-guide-example-end="" style={{ margin: 0, padding: '0 10px 6px', fontSize: 13.5, lineHeight: 1.5, color: C.ink2, textWrap: 'pretty' }}>{GUIDE.example.end}</p>
      </Card>
      <div role="status" data-hub-guide-example-said="" style={{ position: 'absolute' }}>{lit ? <Unseen>{PLANS.chart.step(lit.number, lit.heading)} {lit.line}</Unseen> : null}</div>
    </div>
  );
}

/**
 * The example during the wait.
 * @param {Function} p.arrive   its heading's ref: it takes the focus of the button that opened it, which goes
 * @param {Function} p.onClose  back to the run
 */
export default function GuideExample({ picture, player, archetype, arrive, onClose }) {
  const phone = useHubComposition() === 'phone';
  const title = useId();
  return (
    <section aria-labelledby={title} data-hub-guide-example="wait" style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <GuideHead
          arrive={arrive}
          id={title}
          size={phone ? 18 : 20}
          title={<><Tag tone="gold" style={phone ? { display: 'table', marginBottom: 6 } : { marginRight: 9, verticalAlign: '2px' }}>{GUIDE.example.tag}</Tag> {GUIDE.example.title(archetype.name)}</>}
          lead={leadOf(archetype)}
        />
        <HubButton small onPress={onClose} data-hub-guide-example-close="" style={{ flexShrink: 0 }}>{GUIDE.example.close}</HubButton>
      </div>
      <Stage picture={picture} player={player} phone={phone} />
    </section>
  );
}

/** The same example over a plan with nothing to play. The sheet's own Close closes it. */
export function GuideExampleSheet({ picture, player, archetype, opener, fallbackFocus, onClose, reducedMotion }) {
  const phone = useHubComposition() === 'phone';
  const { tag, title } = GUIDE.example;
  return (
    <HubSheet eyebrow={tag} title={title(archetype.name)} label={`${tag}. ${title(archetype.name)}`} phone={phone} width={1080} onClose={onClose} opener={opener} fallbackFocus={fallbackFocus} reducedMotion={reducedMotion}>
      <div data-hub-guide-example="sheet">
        <p style={{ margin: '-8px 0 14px', fontSize: 14.5, lineHeight: 1.5, color: C.ink2, textWrap: 'pretty' }}>{leadOf(archetype)}</p>
        <Stage picture={picture} player={player} phone={phone} />
      </div>
    </HubSheet>
  );
}

/**
 * The run, made small, while the example plays: what the agents are doing in the run's own words, each company with its five ticks, and how the
 * run ended once it has. Every company of the run stays on it, also one whose plan has gone to the board under it.
 * @param {Function} p.onSee  leaves the example for the plans; offered once there is more than one
 */
export function GuideRunBar({ plans, queue, lit, paused, onSee, reducedMotion }) {
  const phone = useHubComposition() === 'phone';
  const { run, rows } = plans.read.view;
  const over = runIsOver(run);
  const settled = over && queue.length === 0;
  const ready = settled ? runReadyOf(run, rows) : null;
  const stage = PLANS.run.stages[run.state] ?? PLANS.run.stages.filling;
  const words = settled ? run.message ?? (ready === null ? null : PLANS.run.ready(ready, run.direction)) : over ? stage : run.message ?? stage;
  const done = settled && run.finished > 0;
  const edge = done ? C.teal : tint('teal', 0.26);
  return (
    <section aria-label={PLANS.run.label} data-hub-guide-run={run.state} style={{ ...(phone ? UNDER_TABS : null), display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 16px', minWidth: 0, padding: '8px 14px 8px 8px', borderRadius: 14, border: `1px solid ${edge}`, background: `linear-gradient(${tint('teal', done ? 0.14 : 0.05)}, ${tint('teal', done ? 0.14 : 0.05)}), ${C.surface}` }}>
      <GuideFigure size={phone ? 36 : 42} alive={plans.run.working} paused={paused} reducedMotion={reducedMotion} />
      <p role="status" data-hub-guide-run-says="" style={{ margin: 0, flex: '1 1 150px', minWidth: 0, fontSize: phone ? 13.5 : 14.5, fontWeight: 600, lineHeight: 1.4, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{words}</p>
      {/* On the phone the companies have a row of their own, under the button; and it is there before they are, so the example stays still when they come. */}
      <div style={phone ? { order: 1, flexBasis: '100%', minHeight: 20, paddingLeft: 6 } : undefined}>
        {run.forms.length > 0 ? (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: phone ? '4px 12px' : '4px 18px' }}>
            {runBoxesOf(run, { queue }).map((box) => (
              <li key={box.id} data-hub-guide-run-company={box.failed ? 'not_finished' : box.finished ? 'finished' : 'running'} style={{ display: 'flex', alignItems: 'flex-start', gap: phone ? 3 : 4, fontSize: phone ? 12.5 : 13, lineHeight: '20px', color: C.ink2 }}>
                <strong style={{ marginRight: 3, fontWeight: 600, color: C.ink }}>{box.symbol}</strong>
                {box.failed ? PLANS.run.marks.failed : box.parts.map(({ key, tick, mark, lighting }) => <Mark key={key} mark={mark} lighting={lighting} tick={tick} onLit={lit} reducedMotion={reducedMotion} />)}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {settled && run.finished > 1 ? <HubButton kind="primary" small onPress={onSee} data-hub-guide-see="">{GUIDE.example.see}</HubButton> : null}
    </section>
  );
}
