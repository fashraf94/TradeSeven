// src/components/CommandCenter/sections/DirectionBox.jsx
//
// The Plans tab, session 2 — WHERE THE PLAYER GIVES A DIRECTION (the go of 23 Dec 2026, section 4). Their words, or one of the server's
// offered directions; nothing starts but by "Find plans", the return key in the box, or "Try again".
//   - A tap on an offer only picks it: its words fill the box, and the quiet line under the offers says why it is offered. A reason the
//     server sends a footnote with has it under the line, small. Typing, or another pick, takes both away; the words are then the player's own.
//   - The box is off while a start is out, while a run is in flight, when today's are used and when the server says it is closed
//     (`blocked`, its own line). The count beside the button is the server's: "1 of 2 today".
//   - The words, and the offer they came from, stay after a refusal or a cut connection, and through a change of tab (`draft`, the
//     hook's). They go once the server has taken them, wherever the player was then (`cleared`, the hook's). They are only ever drawn as text, and only ever sent in a request's body.
//   - "Try again" sends the same press again: its hook gives it the same request id, so it cannot be paid for twice.
//   - With the onboarding guide's switch on, the draft can hold the thought its words came from too (GuideThought.jsx). It stays with them as they
//     are changed, and goes along with the start, so one that failed is sent again whole. It goes with a picked offer, and when the box is emptied.
//   - A company the last run found is put in the box from outside it, by a tap under that run's line (`filled`, the hook's; `fillerOf` below). A
//     return key still held down from that tap sends nothing. A place's words, or a company, come from Connections the same way (ConnectionsTab.jsx).
//   - Asked for from another section (`arriving`), the box takes the focus itself as it is drawn, with a board under it or without.
// While the start is out the button and the box keep the focus; once the run is there the focus goes to the panel, which stays.
// No effect, timer, listener or observer.

import React, { useCallback, useId, useRef, useState } from 'react';
import { ONBOARDING_GUIDE_ENABLED } from '../../../config/onboardingGuideFlags';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR_2, MONO, tint } from '../hub/hubStyle';
import { runIsOn } from '../hub/planRunModel';
import { HubButton, HubLink, Label } from '../HubParts';
import { pillStyle } from './PlanParts';

/** Why the box is off, when that is a line of its own: the server's, else that today's directions are used. */
export function closedLineOf({ blocked, runs }) {
  if (blocked) return blocked.message;
  return runs !== null && runs.usedToday >= runs.perDay ? PLANS.direction.bothUsed : null;
}

/** Is the box off: closed, or a run is on? The one answer to that, for the box itself and for what comes from Connections. */
export const boxIsOff = (view) => closedLineOf(view) !== null || runIsOn(view.run);

/** To the box: for "Start a new idea" in the row of a plan that ended, for what came from Connections, and for a company the last run found. While it is off its own line says why, so it is shown, and the panel has the focus. */
export function goToBox(from) {
  const panel = from.closest('[data-hub-book-panel]');
  const box = panel?.querySelector('[data-hub-plans-words]') ?? null;
  (box ?? panel)?.scrollIntoView?.({ block: box ? 'center' : 'start' });
  (box && !box.disabled ? box : panel)?.focus({ preventScroll: true });
}

/**
 * What a tap on a company the last run found does where this box is on the screen (RunPanel.jsx `onName`): its text goes in the box, and the focus
 * with it. Nothing is sent. Null while the box is closed: the names are then no buttons.
 */
export const fillerOf = (plans) => (closedLineOf(plans.read.view) !== null ? null : ({ write }, from) => {
  plans.fill(write);
  goToBox(from);
});

/** The words go to an agent, not to a form the browser knows: nothing is filled in for the player, the phone's return key sends, and the phone
 *  is asked to put no capital letter of its own (with one, an area such as "uranium" can be read as another kind of direction). */
const TYPING = /* @__PURE__ */ Object.freeze({ autoComplete: 'off', autoCapitalize: 'none', enterKeyHint: 'go' });

function Offer({ offer, picked, off, onPick }) {
  return (
    <button
      type="button"
      aria-pressed={picked}
      disabled={off}
      onClick={() => onPick(offer)}
      data-hub-plans-offer={offer.id}
      style={pillStyle({ picked, off })}
    >
      <Label size={13} weight={500} style={{ overflowWrap: 'anywhere' }}>{offer.text}</Label>
    </button>
  );
}

export default function DirectionBox({ plans }) {
  const { view } = plans.read;
  const { busy, error } = plans.starting;
  const { cleared, filled, arriving } = plans;
  const [kept, setKept] = useState(() => ({ ...plans.draft.current, cleared, filled }));
  let now = kept;
  // The hook took the words out, as the server has them, or put a company in. Set while it renders, the hub's own pattern.
  if (kept.cleared !== cleared || kept.filled !== filled) {
    now = { ...plans.draft.current, cleared, filled };
    setKept(now);
  }
  const { text: words, offer: picked } = now;
  const field = useId();
  const closed = closedLineOf(view);
  const off = boxIsOff(view);
  const ready = !off && !busy && words.trim() !== '';
  const form = useRef(null);
  // Asked for in another section, it takes the focus as it comes, and what was asked for is dropped as it is given.
  // The box goes off while the focus is in it: a start refused because a run is there already, the day's last one used. An element that is
  // off drops the focus, so the panel takes it, once, as it happens.
  const holdForm = useCallback((el) => {
    form.current = el;
    if (el && arriving.current === 'box') {
      arriving.current = null;
      goToBox(el);
    } else if (el && off && el.contains(document.activeElement)) el.closest('[role="tabpanel"]')?.focus({ preventScroll: true });
  }, [off, arriving]);

  const write = (text, offer = null) => {
    plans.draft.current = ONBOARDING_GUIDE_ENABLED ? { text, offer, from: offer || text.trim() === '' ? null : plans.draft.current.from ?? null } : { text, offer };
    setKept({ text, offer, cleared, filled });
  };
  const send = async (event) => {
    event?.preventDefault?.();
    if (!ready || event?.repeat) return;
    const panel = form.current?.closest('[role="tabpanel"]');
    const taken = await plans.start(ONBOARDING_GUIDE_ENABLED ? { text: words, offerId: picked?.id ?? null, startedFrom: plans.draft.current.from ?? null } : { text: words, offerId: picked?.id ?? null });
    // A tap may have left the focus nowhere at all: once the run is there, it is on the panel.
    if (taken && document.activeElement === document.body) panel?.focus({ preventScroll: true });
  };
  // The link goes as it is pressed, so it hands the focus to the button first.
  const retry = (event) => {
    form.current?.querySelector('[data-hub-plans-find]')?.focus();
    send(event);
  };
  // One line for one fact: a box that is closed says why above, and the refusal that told of it goes.
  const line = error && closed === null ? error.message ?? (error.network ? PLANS.dropped : PLANS.failed) : null;

  return (
    <form
      ref={holdForm}
      onSubmit={send}
      data-hub-plans-box={closed ? 'closed' : off ? 'run' : busy ? 'busy' : 'open'}
      style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0, margin: 0, padding: '14px 14px 12px', borderRadius: 16, background: C.surface, border: `1px solid ${tint('teal', off ? 0.14 : 0.34)}` }}
    >
      <label htmlFor={field} style={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em', color: C.ink }}>{PLANS.direction.title}</label>
      <textarea
        id={field}
        rows={2}
        value={words}
        maxLength={view.directionMax ?? undefined}
        placeholder={PLANS.direction.example}
        disabled={off}
        readOnly={busy}
        {...TYPING}
        onChange={(event) => write(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) send(event); }}
        data-hub-plans-words=""
        style={{ appearance: 'none', font: 'inherit', fontSize: 16, lineHeight: 1.4, width: '100%', minHeight: 58, maxHeight: 180, fieldSizing: 'content', resize: 'none', padding: '9px 12px', borderRadius: 11, background: C.bg, border: `1px solid ${HAIR_2}`, color: off ? C.ink2 : C.ink }}
      />
      {closed !== null ? <p data-hub-plans-closed="" style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{closed}</p> : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px 14px' }}>
        <span data-hub-plans-used="" style={{ fontFamily: MONO, fontSize: 12.5, color: C.ink2 }}>{view.runs ? PLANS.direction.used(view.runs.usedToday, view.runs.perDay) : null}</span>
        {/* While the start is out it stays a button that can hold the focus; it sends nothing (`ready`). */}
        <HubButton kind="primary" onPress={ready || busy ? send : undefined} aria-disabled={busy ? true : undefined} aria-busy={busy} data-hub-plans-find="" style={busy ? { opacity: 0.6 } : undefined}>{PLANS.direction.find}</HubButton>
      </div>
      {/* Always in the page, so a screen reader hears the line when it arrives. */}
      <div role="status" data-hub-plans-start-error={line ? '' : undefined} style={line ? { display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4, fontSize: 13, lineHeight: 1.45, color: C.ink } : { position: 'absolute' }}>
        {line ? <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{line}</span> : null}
        {line && error.unanswered && ready ? <HubLink onPress={retry}>{PLANS.retry}</HubLink> : null}
      </div>
      {view.offers.length > 0 && closed === null ? (
        <div data-hub-plans-offers="" style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
          <span style={{ fontSize: 13, color: C.ink2 }}>{PLANS.direction.offers}</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {view.offers.map((offer) => <Offer key={offer.id} offer={offer} picked={picked?.id === offer.id} off={off || busy} onPick={(o) => write(o.text, o)} />)}
          </div>
          {picked?.why ? <span data-hub-plans-why="" style={{ fontSize: 12.5, lineHeight: 1.45, color: C.ink2, textWrap: 'pretty' }}>{picked.why}</span> : null}
          {picked?.why && picked.footnote ? <span data-hub-plans-footnote="" style={{ fontSize: 11.5, lineHeight: 1.45, color: C.ink2, textWrap: 'pretty' }}>{picked.footnote}</span> : null}
        </div>
      ) : null}
    </form>
  );
}
