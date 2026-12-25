// src/components/CommandCenter/sections/GuidedWork.jsx
//
// The onboarding guide — WHAT STANDS OVER THE BOARD while the guide is on, in the place of today's box and run (sections/PlansTab.jsx).
// The part is worked out from the tab's own answer (hub/guideModel.js); everything the server says is still said by the tab's own parts:
//   - part 2: the strip, the last run when it ended with nothing, and the places; the thought screen in their place once one was pressed.
//     When no direction can be given now it is today's box, which says why;
//   - part 3: the strip and the run as it moves;
//   - part 4: the strip and how the run ended, over the board.
// With the guide over, or no part for the player, it is today's tab, to the letter.
// THE FOCUS goes along: a screen that opens takes it, what was pressed takes it back, and one that goes by itself hands it to the panel.
// No effect, timer, listener or observer.

import React, { useCallback, useRef } from 'react';
import { useHubComposition } from '../HubParts';
import { GUIDE_COPY as GUIDE } from '../hub/guideCopy';
import { useGuide } from '../hub/guideContext';
import { GUIDE_LINES, GUIDE_PARTS, canStartOf, guideAtOf, hasPattern } from '../hub/guideModel';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { runIsOver } from '../hub/planRunModel';
import { plansNoneYet } from '../hub/plansTabs';
import DirectionBox from './DirectionBox';
import { GuideStrip } from './GuideParts';
import GuideThought, { GuidePlaces, OWN_WORDS } from './GuideThought';
import { PlansLine } from './PlanParts';
import RunPanel from './RunPanel';

/** The strip's line, in the approved words. */
function lineOf(line, { agent, archetype }) {
  const pattern = hasPattern(archetype?.codeId) ? archetype.name : null;
  switch (line) {
    case GUIDE_LINES.START: return GUIDE.strip.start(agent);
    case GUIDE_LINES.NOTHING: return GUIDE.strip.nothing;
    case GUIDE_LINES.NOTHING_BOTH_USED: return GUIDE.strip.nothingBothUsed;
    case GUIDE_LINES.WAIT: return GUIDE.strip.wait;
    case GUIDE_LINES.READ_ONE: return GUIDE.strip.read(false, pattern);
    case GUIDE_LINES.READ_SEVERAL: return GUIDE.strip.read(true, pattern);
    default: return null;
  }
}

/** The screen a press opened. */
const SCREEN = 'screen';
/** A part that can go while the focus is in it (a run was started from it): the panel, which stays, takes it. Read as the part goes, while it is still there. */
const handsOn = (el) => () => {
  if (el.contains(document.activeElement)) el.closest('[role="tabpanel"]')?.focus({ preventScroll: true });
};

export default function GuidedWork({ plans, sheet, queue, lit, reducedMotion }) {
  const guide = useGuide();
  const phone = useHubComposition() === 'phone';
  const { view } = plans.read;
  // What takes the focus as it is drawn. Asked for by a press and dropped as it is given, so coming back to this tab moves nothing.
  const going = useRef(null);
  const arrive = useCallback((el) => {
    if (!el || going.current === null || going.current !== (el.dataset.hubGuidePlace ?? SCREEN)) return;
    going.current = null;
    el.focus({ preventScroll: true });
    (el.closest('[data-hub-guide-screen]') ?? el).scrollIntoView?.({ block: 'nearest' });
  }, []);

  const run = view.run ? <RunPanel plans={plans} queue={queue} lit={lit} paused={sheet.sheet !== null} reducedMotion={reducedMotion} /> : null;
  const at = guide === null ? null : guideAtOf({
    view,
    over: guide.marks.over,
    after: guide.visit.after,
    held: runIsOver(view.run) && queue.length > 0,
    moves: plans.run.working || plans.run.waits,
    archetype: guide.archetype?.codeId ?? null,
  });
  if (at === null) {
    return (
      <>
        <DirectionBox plans={plans} />
        {run}
        {plansNoneYet(view) ? <PlansLine data-hub-plans-empty="">{PLANS.noPlansYet}</PlansLine> : null}
      </>
    );
  }

  const { visit, change, agent } = guide;
  const think = (thought, takes = SCREEN) => {
    going.current = takes;
    change({ thought });
  };
  if (at.part === GUIDE_PARTS.THOUGHT && canStartOf(view) && visit.thought !== null) {
    const { thought } = visit;
    const back = () => {
      if (thought.step === 'shape' && thought.place !== OWN_WORDS) think({ ...thought, step: 'say' });
      else think(null, thought.place);
    };
    return (
      <div key="thought" ref={handsOn} style={{ minWidth: 0 }}>
        <GuideThought
          plans={plans}
          thought={thought}
          agent={agent}
          onThought={(next) => (next.step === thought.step ? change({ thought: next }) : think(next))}
          onBack={back}
          arrive={arrive}
          reducedMotion={reducedMotion}
        />
      </div>
    );
  }
  return (
    <>
      <div key="strip" ref={handsOn} style={{ minWidth: 0 }}>
        <GuideStrip part={at.part} line={lineOf(at.line, guide)} onSkip={() => guide.mark('over')} />
      </div>
      {run}
      {at.part !== GUIDE_PARTS.THOUGHT ? null : canStartOf(view) ? (
        <GuidePlaces
          view={view}
          agent={agent}
          own={visit.own}
          phone={phone}
          arrive={arrive}
          onWrite={(own) => change({ own })}
          onPlace={(place) => think({ place, text: '', step: 'say' })}
          onOwn={(text) => think({ place: OWN_WORDS, text, step: 'shape' })}
        />
      ) : <DirectionBox plans={plans} />}
    </>
  );
}
