// src/components/CommandCenter/sections/GuidedWork.jsx
//
// The onboarding guide — WHAT STANDS OVER THE BOARD while the guide is on, in the place of today's box and run (sections/PlansTab.jsx).
// The part is worked out from the tab's own answer (hub/guideModel.js); everything the server says is still said by the tab's own parts:
//   - part 2: the strip, the last run when it ended with nothing, and the places; the thought screen in their place once one was pressed.
//     When no direction can be given now it is today's box, which says why. A company that run found opens the direction's own screen, in its box,
//     beside the thought the run began with; a run without one names its companies as plain text, and so does every other part;
//   - part 3: the strip and the run as it moves; and, once the player asked for it, the example of the pattern their archetype waits for, with
//     the run made small over it (GuideExample.jsx). A run that ends meanwhile says so there, and the player leaves the example themselves. A start
//     that was refused because of that run (another browser's) is answered over it, in the server's own line;
//   - part 4: the strip and how the run ended, over the board; and once, for a run that began with a thought, that thought beside the first plan
//     (GuidePlanSheet.jsx).
// Part 5 is where the plan just followed is, in Monitoring (GuidedMonitoring.jsx): with the first Follow the guide is over here.
// With the guide over, or no part for the player, it is today's tab, to the letter. A plan that was followed in another way than the one the guide
// looks on at (the player went back before the answer came; another browser; a day before the guide) leaves its mark here, as the tab shows it.
// THE FOCUS goes along: a screen that opens takes it, what was pressed takes it back, and one that goes by itself hands it to the panel. After
// the example, and after the sheet, it is the strip's, which says what to do now; and so the strip is on the screen again.
// No effect, timer, listener or observer.

import React, { useCallback, useRef } from 'react';
import { HubButton, useHubComposition } from '../HubParts';
import { GUIDE_COPY as GUIDE } from '../hub/guideCopy';
import { useGuide } from '../hub/guideContext';
import { GUIDE_LINES, GUIDE_PARTS, broughtOf, canStartOf, draftOf, guideAtOf, hasFollowed, hasPattern, namesAreButtons, typedInto, typedOf } from '../hub/guideModel';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { runIsOver } from '../hub/planRunModel';
import { plansNoneYet } from '../hub/plansTabs';
import DirectionBox, { closedLineOf, fillerOf } from './DirectionBox';
import GuideExample, { GuideRunBar, useExample } from './GuideExample';
import { GuideStrip } from './GuideParts';
import GuidePlanSheet from './GuidePlanSheet';
import GuideThought, { GuidePlaces, OWN_WORDS, Said, WORDS_BOX, saidOf } from './GuideThought';
import { PlansLine, handsOn } from './PlanParts';
import RunPanel from './RunPanel';

/** The strip's line, in the approved words. */
function lineOf(line, { agent, archetype }) {
  const pattern = hasPattern(archetype?.codeId) ? archetype.name : null;
  switch (line) {
    case GUIDE_LINES.START: return GUIDE.strip.start(agent);
    case GUIDE_LINES.NOTHING: return GUIDE.strip.nothing;
    case GUIDE_LINES.NOTHING_NAMED: return GUIDE.strip.nothingNamed;
    case GUIDE_LINES.NOTHING_BOTH_USED: return GUIDE.strip.nothingBothUsed;
    case GUIDE_LINES.WAIT: return GUIDE.strip.wait;
    case GUIDE_LINES.READ_ONE: return GUIDE.strip.read(false, pattern);
    case GUIDE_LINES.READ_SEVERAL: return GUIDE.strip.read(true, pattern);
    default: return null;
  }
}

/** The screen a press opened, and the strip's button that opens the example. */
const SCREEN = 'screen';
const EXAMPLE = 'example';

export default function GuidedWork({ plans, sheet, queue, lit, reducedMotion }) {
  const guide = useGuide();
  const phone = useHubComposition() === 'phone';
  const { view } = plans.read;
  // The example is open exactly while its player is.
  const { picture, player } = useExample(guide?.archetype?.codeId ?? null, reducedMotion);
  const strip = useRef(null);
  const onStrip = useCallback((el) => {
    strip.current = el.querySelector('[data-hub-guide-strip]');
    return handsOn(el);
  }, []);
  const onExample = useCallback((el) => () => {
    if (el.contains(document.activeElement)) strip.current?.focus();
  }, []);
  // What takes the focus as it is drawn. Asked for by a press and dropped as it is given, so coming back to this tab moves nothing.
  const going = useRef(null);
  const arrive = useCallback((el) => {
    if (!el || going.current === null || going.current !== (el.dataset.hubGuidePlace ?? el.dataset.hubGuideTakes ?? SCREEN)) return;
    const isBox = going.current === WORDS_BOX;
    going.current = null;
    // The caret stands after the company in it, as in today's box, and not before its first letter.
    if (isBox) el.setSelectionRange(el.value.length, el.value.length);
    el.focus({ preventScroll: true });
    // The direction's box stands at the foot of a phone's screen: it is brought into sight itself.
    (isBox ? el : el.closest('[data-hub-guide-screen], [data-hub-guide-strip]') ?? el).scrollIntoView?.({ block: isBox ? 'center' : 'nearest' });
  }, []);

  const runWith = (onName) => (view.run ? <RunPanel plans={plans} queue={queue} lit={lit} paused={sheet.sheet !== null} onName={onName} reducedMotion={reducedMotion} /> : null);
  const at = guide === null ? null : guideAtOf({
    view,
    endOf: plans.read.endOf,
    over: guide.marks.over,
    held: runIsOver(view.run) && (queue.length > 0 || player.open),
    moves: plans.run.working || plans.run.waits,
    archetype: guide.archetype?.codeId ?? null,
  });
  if (at === null) {
    return (
      <>
        {guide !== null && !guide.marks.over && view.notice !== null && hasFollowed(view) ? <span ref={(el) => { if (el) guide.mark('over'); }} hidden data-hub-guide-owes="" /> : null}
        <DirectionBox plans={plans} />
        {runWith(fillerOf(plans))}
        {plansNoneYet(view) ? <PlansLine data-hub-plans-empty="">{PLANS.noPlansYet}</PlansLine> : null}
      </>
    );
  }

  const { visit, change, agent } = guide;
  /** To a screen over the places, or back to them (`open` null): the focus goes to the screen, or to the place it was opened from. */
  const go = (open, takes = SCREEN) => {
    going.current = takes;
    change({ open });
  };
  // The last start, while it is out or did not go through; and why it did not. That is said over the thought it was made with, and over the places,
  // where every way back leads.
  const { busy, error } = plans.starting;
  const sent = busy || error !== null ? visit.sent : null;
  const failed = sent === null ? null : error;
  const type = (place, part) => change({ thoughts: typedInto(visit.thoughts, place, part) });
  /** A company the last run found: in the box of the direction's own screen, beside the thought that run began with. Nothing is sent. */
  const onFound = ({ write }) => {
    const { place, thought } = view.run.startedFrom;
    plans.fill(write);
    going.current = WORDS_BOX;
    change({ thoughts: typedInto(visit.thoughts, place, { text: thought, words: write }), open: { place, step: 'shape' } });
  };
  // What today's box has once the guide is gone: in step with all that is typed and sent here, and with what becomes of a start.
  const draft = <span key="draft" ref={(el) => { if (el) plans.draft.current = draftOf({ thoughts: visit.thoughts, sent }); }} hidden data-hub-guide-draft="" />;
  // A start that the run drawn in part 3 was in the way of: what today's box says of it, which is its own line once the day's directions are used. The
  // line stands in the page from the thought's screen on, with nothing in it: one that came with its words would not be heard.
  const inTheWay = at.part === GUIDE_PARTS.WORK && error?.inFlight ? closedLineOf(view) ?? saidOf(error) : null;
  const refusal = <Said key="refusal" data-hub-plans-start-error={inTheWay ? '' : undefined}>{inTheWay}</Said>;
  if (at.part === GUIDE_PARTS.THOUGHT && canStartOf(view) && visit.open !== null) {
    const { place, step } = visit.open;
    const typed = typedOf(visit.thoughts, place);
    const from = { place, thought: typed.text.trim() };
    return (
      <>
        <div key="thought" ref={handsOn} style={{ minWidth: 0 }}>
          <GuideThought
            plans={plans}
            step={step}
            from={from}
            typed={typed}
            failed={sent?.place === place && sent.thought === from.thought ? failed : null}
            agent={agent}
            paused={sheet.sheet !== null}
            onType={(part) => type(place, part)}
            onNext={() => go({ place, step: 'shape' })}
            onSend={() => change({ sent: from, thoughts: typedInto(visit.thoughts, place, { words: typed.words }) })}
            onBack={() => (step === 'shape' && place !== OWN_WORDS ? go({ place, step: 'say' }) : go(null, place))}
            arrive={arrive}
            reducedMotion={reducedMotion}
          />
        </div>
        {refusal}
        {draft}
      </>
    );
  }

  const waits = at.line === GUIDE_LINES.WAIT;
  const watches = at.part === GUIDE_PARTS.WORK && player.open;
  // What the strip says: nothing of the wait while no step is running (the minute's limit).
  const says = waits && !plans.run.working ? null : lineOf(at.line, guide);
  // Once, for a run this visit saw going, as its last tick has lit; and never over another of the tab's sheets.
  const brought = at.part === GUIDE_PARTS.READ ? broughtOf(view) : null;
  const tells = brought !== null && visit.saw === brought.runId && visit.told !== brought.runId && sheet.sheet === null;
  const skip = () => {
    player.close();
    guide.mark('over');
  };
  const play = () => {
    going.current = SCREEN;
    player.press();
  };
  const leave = () => {
    if (waits) going.current = EXAMPLE;
    player.close();
  };
  return (
    <>
      <div key="strip" ref={onStrip} style={{ minWidth: 0 }}>
        <GuideStrip part={at.part} line={says} keeps={watches ? GUIDE.strip.wait : lineOf(at.line, guide)} onSkip={skip}>
          {waits && picture !== null && !player.open ? <HubButton ref={arrive} kind="accent" onPress={play} data-hub-guide-takes={EXAMPLE}>{GUIDE.example.play}</HubButton> : null}
        </GuideStrip>
      </div>
      {refusal}
      {draft}
      {watches ? (
        // The browser may not hold the example still by scrolling when the run over it grows: on the phone the run would come to lie on it.
        <div key="example" ref={onExample} data-hub-guide-screen="" style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0, scrollMarginTop: phone ? 0 : 64, overflowAnchor: 'none' }}>
          <GuideRunBar plans={plans} queue={queue} lit={lit} paused={sheet.sheet !== null} onSee={player.close} reducedMotion={reducedMotion} />
          <GuideExample picture={picture} player={player} archetype={guide.archetype} arrive={arrive} onClose={leave} />
        </div>
      ) : runWith(at.part === GUIDE_PARTS.THOUGHT && namesAreButtons(view) ? onFound : null)}
      {tells ? <GuidePlanSheet brought={brought} agent={agent} phone={phone} opener={strip.current} onClose={() => change({ told: brought.runId })} reducedMotion={reducedMotion} /> : null}
      {at.part !== GUIDE_PARTS.THOUGHT ? null : canStartOf(view) ? (
        <GuidePlaces
          view={view}
          agent={agent}
          own={typedOf(visit.thoughts, OWN_WORDS).text}
          failed={failed}
          phone={phone}
          arrive={arrive}
          onWrite={(text) => type(OWN_WORDS, { text })}
          onPlace={(place) => go({ place, step: 'say' })}
          onOwn={() => go({ place: OWN_WORDS, step: 'shape' })}
        />
      ) : <DirectionBox plans={plans} />}
    </>
  );
}
