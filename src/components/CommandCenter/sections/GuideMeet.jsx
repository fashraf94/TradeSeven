// src/components/CommandCenter/sections/GuideMeet.jsx
//
// The onboarding guide, part 1 — MEET YOUR TWO AGENTS (the go of Dec 24, 2026), in the place of the card that opens the note
// (sections/PlansTab.jsx). The note sits behind it, so it never leaves a player without a way on:
//   - THE ARCHETYPE THEY HAVE is chosen already when it is one of the two on offer, and Continue sends nothing. With another one they pick one
//     of the two, and are told that their agent's traits are replaced;
//   - A LOCKED ONE (a League week, or a game on the ranked agent) is said before any press, the cards rest, and Continue goes on with it. A
//     lock only the server knew of is said the same way when it refuses; and with that lock gone again the pick is theirs still, and not saved;
//   - A PICK THAT COULD NOT BE SAVED keeps the player here, with Continue as the way to try again. That it is on its way, and that it failed, is
//     the visit's to know (GuideScope.jsx): another of the hub's tabs can be open when the answer comes.
// The pick is saved through the Loadout's own route, for the League loadout by its name: that one is the ranked agent, whose archetype the
// plan page reads. The hub's record of the agent follows by itself.
// Without that record nothing can be said about the archetype: while it loads the tab's own line stands, and with none the card of today does.
// No effect, timer, listener or observer.

import React, { use, useId } from 'react';
import { LEAGUE_HIDE_ENABLED } from '../../../config/featureFlags';
import { LOADOUT_COPY } from '../../../constants/loadoutCopy';
import { LOADOUT_KINDS } from '../../../constants/perGameLoadout';
import { changeLoadoutArchetype } from '../../../services/loadoutService';
import { HubAgentFormContext } from '../HubAgentForm';
import { HubButton, LoadingLine, useHubComposition } from '../HubParts';
import { archetypeLines } from '../hub/archetypeLines';
import { GUIDE_COPY as GUIDE } from '../hub/guideCopy';
import { useGuide } from '../hub/guideContext';
import { GUIDE_ARCHETYPES, MEET_STATES, lockRefusalOf, meetOf } from '../hub/guideModel';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR, HAIR_2, MONO, tint } from '../hub/hubStyle';
import { PerGameLoadoutContext } from '../hub/perGameLoadoutContext';
import { PLANS_SHEETS } from '../hub/plansTabs';
import { GuideFigure, GuideHead } from './GuideParts';
import { PlansLine } from './PlanParts';

/** `share` and `from`: how the two halves lie beside each other, and the width below which they lie one over the other. */
function Half({ tone, share, from, figure, role, roleId, name, children }) {
  return (
    <section style={{ flex: `${share} 1 ${from}px`, minWidth: 0, padding: '20px 18px 22px', background: `radial-gradient(ellipse at 18% 16%, ${tint(tone, 0.13)}, transparent 56%), ${C.surface}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
        {figure}
        <div style={{ minWidth: 0 }}>
          <p id={roleId} style={{ margin: '0 0 3px', fontSize: 13, fontWeight: 600, color: tone === 'gold' ? C.gold : C.teal }}>{role}</p>
          <h3 data-hub-guide-meet-name={tone} style={{ margin: 0, fontSize: 21, fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.018em', color: C.ink, overflowWrap: 'anywhere' }}>{name}</h3>
        </div>
      </div>
      {children}
    </section>
  );
}

const Does = ({ children, style }) => <p style={{ margin: '12px 0 0', fontSize: 14, lineHeight: 1.5, color: C.ink, textWrap: 'pretty', ...style }}>{children}</p>;

function Pick({ codeId, chosen, off, onPick, figure, reducedMotion }) {
  const edge = chosen ? C.gold : HAIR_2;
  return (
    <button
      type="button"
      aria-pressed={chosen}
      disabled={off}
      onClick={() => onPick(codeId)}
      data-hub-guide-pick={codeId}
      style={{ appearance: 'none', font: 'inherit', display: 'flex', alignItems: 'center', gap: 13, width: '100%', minWidth: 0, padding: '9px 14px 9px 9px', borderRadius: 14, textAlign: 'left', cursor: off ? 'not-allowed' : 'pointer', background: chosen ? tint('gold', 0.1) : 'transparent', border: `1px solid ${edge}`, boxShadow: chosen ? `0 0 0 1px ${tint('gold', 0.7)} inset` : 'none' }}
    >
      <GuideFigure size={figure} archetype={codeId} reducedMotion={reducedMotion} />
      <span style={{ minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 16, fontWeight: 700, lineHeight: 1.3, color: C.ink }}>{archetypeLines(codeId).name}</span>
        <span style={{ display: 'block', marginTop: 1, fontSize: 13.5, lineHeight: 1.42, color: C.ink2, textWrap: 'pretty' }}>{GUIDE.meet.one[codeId]}</span>
      </span>
    </button>
  );
}

/** Why the archetype cannot be changed now, in the approved words. */
function heldLineOf({ lock, pattern }, name) {
  if (lock.kind === 'week') return pattern ? GUIDE.meet.lockedWeek(name, lock.day) : GUIDE.meet.lockedWeekNoPattern(name, lock.day);
  return pattern ? GUIDE.meet.lockedGame(name) : GUIDE.meet.lockedGameNoPattern(name);
}

function GuideMeet({ guide, scope, sheet, reducedMotion }) {
  const { visit, change, reads, archetype: has, agent, named } = guide;
  const wide = useHubComposition() !== 'phone';
  const role = useId();
  const { saving: busy } = visit;
  const meet = meetOf({ scope, has, leagueHidden: LEAGUE_HIDE_ENABLED, refused: visit.refused });
  const locked = meet.state === MEET_STATES.LOCKED;
  const pick = locked ? has?.codeId ?? null : visit.pick ?? (meet.pattern ? has.codeId : null);
  const changes = !locked && pick !== null && pick !== has?.codeId;
  // Said of a pick that is still to be saved: one the hub's record holds by now was saved after all.
  const failed = visit.failed && changes;
  const name = pick === null ? null : archetypeLines(pick).name;
  // An unchanged pick needs no answer about the week: nothing is asked for.
  const ready = locked || (pick !== null && (!changes || meet.state === MEET_STATES.OPEN));
  const figure = wide ? 120 : 84;

  const choose = (codeId) => change({ pick: codeId, failed: false });
  const go = async (event) => {
    if (busy) return;
    const button = event.currentTarget;
    if (changes) {
      change({ saving: true, failed: false });
      const error = await changeLoadoutArchetype(scope.agent.id, pick, LOADOUT_KINDS.LEAGUE).then(() => null, (e) => e ?? new Error());
      // The answer is newer than the hub's own reads as they are now, and one of them can have come since the press.
      if (error !== null) {
        change({ saving: false, failed: true, refused: lockRefusalOf(error, reads.current) });
        return;
      }
      change({ saving: false, saved: { to: pick, after: reads.current.agent }, pick: null });
    }
    // Another of the hub's tabs was opened meanwhile: the note does not open over it. The pick is saved, and Meet says so on return.
    if (button.isConnected) sheet.open(PLANS_SHEETS.NOTICE)({ currentTarget: button });
  };

  return (
    <div ref={(el) => { if (el) reads.current = scope; }} data-hub-guide-meet={meet.state} style={{ display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
      <GuideHead title={GUIDE.meet.title} lead={GUIDE.meet.lead} center size={wide ? 28 : 24} />
      {/* The hairline between the halves is the gap, so it lies between them side by side and one over the other. */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 1, borderRadius: 20, overflow: 'hidden', border: `1px solid ${HAIR}`, background: HAIR }}>
        <Half tone="teal" share={82} from={290} figure={<GuideFigure size={figure} alive paused={sheet.sheet !== null} reducedMotion={reducedMotion} />} role={GUIDE.meet.agent} name={agent.first}>
          <Does>{GUIDE.meet.agentDoes}</Does>
          {named ? <Does style={{ fontSize: 13, color: C.ink2 }}><span data-hub-guide-named="">{GUIDE.meet.named}</span></Does> : null}
        </Half>
        <Half
          tone="gold"
          share={118}
          from={330}
          roleId={role}
          role={GUIDE.meet.archetype}
          name={name ?? GUIDE.meet.pick}
          figure={pick === null
            ? <span aria-hidden="true" data-hub-guide-slot="" style={{ width: figure, height: figure, flexShrink: 0, borderRadius: '50%', border: `1px dashed ${tint('gold', 0.4)}`, display: 'grid', placeItems: 'center', fontFamily: MONO, fontSize: 32, color: C.gold }}>?</span>
            : <GuideFigure size={figure} archetype={pick} alive paused={sheet.sheet !== null} reducedMotion={reducedMotion} />}
        >
          {locked && !meet.pattern ? null : <Does>{GUIDE.meet.archetypeDoes}</Does>}
          <div role="group" aria-labelledby={role} style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 16 }}>
            {GUIDE_ARCHETYPES.map((codeId) => <Pick key={codeId} codeId={codeId} chosen={codeId === pick} off={busy || meet.state !== MEET_STATES.OPEN} onPick={choose} figure={wide ? 56 : 46} reducedMotion={reducedMotion} />)}
          </div>
          {meet.state === MEET_STATES.CHECKING ? <LoadingLine style={{ marginTop: 12 }}>{LOADOUT_COPY.lines.checking}</LoadingLine> : null}
          {/* Always in the page, so a lock the server names after the press is heard. */}
          <div role="status" data-hub-guide-meet-lock={locked ? meet.lock.kind : undefined}>
            {locked && name ? <Does>{heldLineOf(meet, name)}</Does> : null}
          </div>
          {changes ? <Does><span data-hub-guide-traits="">{GUIDE.meet.traits(name)}</span></Does> : null}
        </Half>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '8px 16px' }}>
        <HubButton kind="primary" full={!wide} onPress={ready ? go : undefined} aria-busy={busy} data-hub-guide-meet-go="" style={{ minHeight: 50, padding: '0 30px', ...(busy ? { opacity: 0.6 } : null) }}>{GUIDE.meet.go}</HubButton>
        <p role="status" data-hub-guide-meet-line="" style={{ margin: 0, fontSize: 13.5, lineHeight: 1.45, color: failed ? C.ink : C.ink2 }}>{failed ? GUIDE.meet.notSaved : locked ? null : pick === null ? GUIDE.meet.pickFirst : GUIDE.meet.later}</p>
      </div>
    </div>
  );
}

/** What stands before the note: Meet; or, with the guide over or no record of the agent, `card`, today's way to it. */
export default function GuidedNotice({ card, sheet, reducedMotion }) {
  const guide = useGuide();
  const read = use(HubAgentFormContext);
  const scope = use(PerGameLoadoutContext);
  if (guide === null || guide.marks.over) return card;
  if (scope?.agent) return <GuideMeet guide={guide} scope={scope} sheet={sheet} reducedMotion={reducedMotion} />;
  return read?.status === 'loading' ? <PlansLine role="status" data-hub-plans-loading="">{PLANS.loading}</PlansLine> : card;
}
