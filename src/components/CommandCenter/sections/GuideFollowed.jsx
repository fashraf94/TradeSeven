// src/components/CommandCenter/sections/GuideFollowed.jsx
//
// The onboarding guide, part 5 — RIGHT AFTER THE FIRST FOLLOW (N1 to N6 of the approved words), once, in the place of the plan's page
// (sections/GuidedPage.jsx): what happens now without the player. The archetype reads the chart every market night; the research agent checks the
// idea on the day the server named, and asks these questions then.
//   - ONE REAL DAY. It is the plan's own check day, as the server sent it; when it sent none, the day has passed and the check is made on the next
//     market night. The archetype's nights are said once, in words, and no date is made up for them.
//   - An archetype with no pattern reads no chart here, so its night and its question are left out.
//   - The parts come in one after another; a tap brings them all, and with reduced motion they are there at once. The way on is there from the start.
// No effect, timer, listener or observer.

import React from 'react';
import { GUIDE_COPY as GUIDE } from '../hub/guideCopy';
import { C, MONO, tint } from '../hub/hubStyle';
import { HubButton, useHubComposition } from '../HubParts';
import { Arrive, GuideFigure, GuideHead, useArrival } from './GuideParts';

/** One of the two agents over what it does from now on. `day`: when, for the one whose day is known. */
function Watcher({ figure, day = null, tone, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, minWidth: 0, textAlign: 'center' }}>
      {figure}
      {day ? <p data-hub-guide-check-day="" style={{ margin: 0, fontFamily: MONO, fontSize: 14, fontWeight: 700, lineHeight: 1.35, color: C.teal }}>{day}</p> : null}
      <p style={{ margin: 0, maxWidth: 260, fontSize: 15, fontWeight: 600, lineHeight: 1.4, color: tone, textWrap: 'balance', overflowWrap: 'anywhere' }}>{children}</p>
    </div>
  );
}

/**
 * @param {string}      p.stock      the stock just followed
 * @param {string|null} p.day        the plan's check day in words, or null
 * @param {object}      p.agent      what the research agent is called (guideCopy.js agentCalled)
 * @param {object|null} p.archetype  the player's archetype when it has a pattern; else null
 * @param {string|null} p.other      another plan of the run that is left to open: its stock
 * @param {boolean}     p.paused     a sheet lies over the page: the figure rests under it
 * @param {Function}    p.arrive     the heading's ref
 */
export default function GuideFollowed({ stock, day, agent, archetype, other, paused, arrive, onWhere, onOther, reducedMotion }) {
  const phone = useHubComposition() === 'phone';
  const { title, bought, nights, checks, nextNight, questions, where, openOther } = GUIDE.followed;
  const asked = questions.filter((_, i) => i < 2 || archetype);
  const first = archetype ? 2 : 1;
  const arrival = useArrival(first + 1 + asked.length, reducedMotion);
  const [small, big] = phone ? [58, 96] : [92, 156];
  const between = `linear-gradient(90deg, ${C.gold}, ${C.teal})`;
  return (
    <section data-hub-guide-followed="" onClick={arrival.all} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: phone ? 18 : 30, minWidth: 0, scrollMarginTop: phone ? 0 : 64, padding: phone ? '10px 0 18px' : '26px 0 34px', background: `radial-gradient(ellipse 60% 46% at 50% 26%, ${tint('teal', 0.09)}, transparent 70%)` }}>
      <Arrive at={1} arrival={arrival}>
        <GuideHead arrive={arrive} title={title(stock)} lead={bought} center size={phone ? 22 : 30} />
      </Arrive>
      <div style={{ width: '100%', maxWidth: 760, display: 'grid', gridTemplateColumns: archetype ? 'minmax(0, 1fr) minmax(24px, 0.7fr) minmax(0, 1.2fr)' : 'minmax(0, 1fr)', alignItems: 'end' }}>
        {archetype ? (
          <Arrive at={2} arrival={arrival} data-hub-guide-nights="">
            <Watcher figure={<GuideFigure size={small} archetype={archetype.codeId} reducedMotion={reducedMotion} />} tone={C.gold}>{nights(archetype.name)}</Watcher>
          </Arrive>
        ) : null}
        {archetype ? <span aria-hidden="true" style={{ alignSelf: 'center', height: 3, borderRadius: 2, background: between, opacity: 0.6 }} /> : null}
        <Arrive at={first + 1} arrival={arrival} data-hub-guide-check="">
          <Watcher figure={<GuideFigure size={big} alive paused={paused} reducedMotion={reducedMotion} />} day={day ?? nextNight} tone={C.teal}>{checks(agent)}</Watcher>
        </Arrive>
      </div>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, width: '100%', maxWidth: 1060, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: phone ? 9 : 12 }}>
        {asked.map(({ ask, how }, i) => (
          <Arrive key={ask} as="li" at={first + 2 + i} arrival={arrival} data-hub-guide-question={i + 1} style={{ minWidth: 0, display: 'flex', gap: 12, padding: phone ? '13px 14px' : '16px 17px 17px', borderRadius: 16, border: `1px solid ${tint('teal', 0.24)}`, background: tint('teal', 0.05) }}>
            <span aria-hidden="true" style={{ width: 28, height: 28, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', fontFamily: MONO, fontSize: 13, fontWeight: 700, lineHeight: 1, background: C.teal, color: C.bg }}>{i + 1}</span>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: phone ? 15.5 : 17, fontWeight: 700, lineHeight: 1.3, letterSpacing: '-0.012em', color: C.ink, textWrap: 'balance' }}>{ask}</span>
              <span style={{ display: 'block', marginTop: 5, fontSize: phone ? 13.5 : 14, lineHeight: 1.45, color: C.ink2, textWrap: 'pretty' }}>{how(archetype?.name)}</span>
            </span>
          </Arrive>
        ))}
      </ol>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, width: phone ? '100%' : 'auto' }}>
        <HubButton kind="primary" full={phone} onPress={onWhere} data-hub-guide-where="" style={{ minHeight: 50, padding: '0 24px' }}>{where}</HubButton>
        {other ? <HubButton full={phone} onPress={onOther} data-hub-guide-other="" style={{ minHeight: 50, padding: '0 24px', whiteSpace: 'normal' }}>{openOther(other)}</HubButton> : null}
      </div>
    </section>
  );
}
