// src/components/CommandCenter/sections/GuideThought.jsx
//
// The onboarding guide, part 2 — FROM SOMETHING THE PLAYER SAW TO A DIRECTION (the go of Dec 24, 2026):
//   - THE PLACES a thought can come from, and a box for one that comes from nowhere in particular;
//   - THE THOUGHT, in the player's own words. The grey example in the box is only ever an example: an empty box sends nothing;
//   - THE DIRECTION, which is the player's own too: what they saw, what the agent asks of it, and the box where they answer. Nothing reads the
//     thought to fill that box in, no word of it is picked out, and the thought is never sent as the direction. It goes along beside it
//     (`startedFrom`), so the plan can say later where it came from.
// What is typed is held by the visit, each thought and its direction with the place they are about (GuideScope.jsx): nothing of it is lost to
// another tab or another place, and a start that failed is sent again whole. Why it failed is said over the thought it was made with, and over the
// places, where every way back leads; over no other thought. Nothing is kept in the browser.
// No effect, timer, listener or observer.

import React, { useId, useRef, useState } from 'react';
import { GUIDE_COPY as GUIDE } from '../hub/guideCopy';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR, HAIR_2, MONO, PHONE_TARGET, tint } from '../hub/hubStyle';
import { HubButton, HubLink } from '../HubParts';
import { Arrive, CONTAINER, GuideFigure, GuideHead, fieldStyle, useArrival } from './GuideParts';

/** The place of a thought that comes from nowhere in particular, by the server's code. */
export const OWN_WORDS = 'own_words';
/** What the direction's own box is asked for by when it is to take the focus (GuidedWork.jsx `arrive`). */
export const WORDS_BOX = 'words';
/** The server cuts a thought here (api/_utils/directionPlans/startedFrom.js), so the box takes no more. */
export const THOUGHT_MAX = 160;

/** How each box is typed into. For the direction no capital is set by the keyboard: a capital in the area can turn it into another kind of direction. */
const WRITING = /* @__PURE__ */ Object.freeze({ autoComplete: 'off', enterKeyHint: 'next' });
const DIRECTING = /* @__PURE__ */ Object.freeze({ autoComplete: 'off', autoCapitalize: 'none', enterKeyHint: 'go' });

/** One simple line drawing for each place. */
const DRAWN = {
  x: <path d="M5 5l14 14M19 5L5 19" />,
  news: <path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4" />,
  youtube: <g><rect x="3" y="6" width="18" height="12.5" rx="3.5" /><path d="M10.3 9.6l4.6 2.7-4.6 2.7z" fill="currentColor" /></g>,
  reddit: <g><path d="M4 12a7.5 6.3 0 1 1 4 5.6L4.6 19z" /><path d="M12 15V9.4M9.6 11.6L12 9.2l2.4 2.4" /></g>,
  tiktok: <g><rect x="7" y="3" width="10.5" height="18" rx="2.6" /><path d="M11 15.4a1.6 1.6 0 1 1-1-1.5M11 15.4V8.2c.5 1.5 1.6 2.3 3 2.4" /></g>,
  own_words: <path d="M4 19.5l1-4L16.5 4a2 2 0 0 1 3 3L8 18.5z" />,
};
export function PlaceIcon({ place, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <g fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">{DRAWN[place]}</g>
    </svg>
  );
}

/** By the width the places have, not the window's: five side by side, three, or one under the other. */
const PLACES_CSS = `[data-hub-guide-places] { container-type: inline-size; }
[data-hub-guide-place-list] { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
[data-hub-guide-place] { display: flex; align-items: center; gap: 12px; } [data-hub-guide-tell] { margin-left: auto; }
${CONTAINER} (min-width: 480px) { [data-hub-guide-place-list] { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; } [data-hub-guide-place] { flex-direction: column; align-items: flex-start; gap: 9px; } [data-hub-guide-tell] { margin-left: 0; margin-top: auto; } }
${CONTAINER} (min-width: 780px) { [data-hub-guide-place-list] { grid-template-columns: repeat(5, minmax(0, 1fr)); } }`;

/** Why a start did not go through: the server's own line, or that there was no answer. */
export const saidOf = (error) => error.message ?? (error.network ? PLANS.dropped : PLANS.failed);

const used = (view) => (view.runs ? <span data-hub-plans-used="" style={{ fontFamily: MONO, fontSize: 12.5, color: C.ink2, whiteSpace: 'nowrap' }}>{PLANS.direction.used(view.runs.usedToday, view.runs.perDay)}</span> : null);

/** A line under a box, heard when it arrives. Always in the page; with nothing to say it takes no room. */
export const Said = ({ children, ...rest }) => <p role="status" {...rest} style={children ? { flexBasis: '100%', margin: 0, fontSize: 13.5, lineHeight: 1.45, color: C.ink, overflowWrap: 'anywhere' } : { position: 'absolute', margin: 0 }}>{children}</p>;

/**
 * Where a thought can come from.
 * @param {string} p.own                 the words in the box
 * @param {object|null} p.failed         why the last start did not go through
 * @param {function} p.onPlace(place)    one of the five was pressed
 * @param {function} p.onOwn()           the player's own words were sent on; `onWrite` as they are typed
 * @param {function} p.arrive            handed each place's button and the box: the one the player comes back to takes the focus
 */
export function GuidePlaces({ view, agent, own, failed, onWrite, onPlace, onOwn, arrive, phone }) {
  const title = useId();
  const [empty, setEmpty] = useState(false);
  const send = (event) => {
    event.preventDefault();
    const ready = own.trim() !== '';
    setEmpty(!ready);
    if (ready) onOwn();
  };
  return (
    <section aria-labelledby={title} data-hub-guide-places="" style={{ minWidth: 0 }}>
      <style>{PLACES_CSS}</style>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '2px 12px', margin: '2px 2px 9px' }}>
        <h2 id={title} style={{ margin: 0, fontSize: 18, fontWeight: 700, letterSpacing: '-0.014em', lineHeight: 1.3, color: C.ink }}>{GUIDE.places.title}</h2>
        {used(view)}
      </div>
      <div style={{ position: 'relative', margin: failed ? '0 2px 11px' : 0 }}><Said data-hub-plans-start-error={failed ? '' : undefined}>{failed ? saidOf(failed) : null}</Said></div>
      <div data-hub-guide-place-list="">
        {Object.keys(GUIDE.places.names).map((place) => (
          <button key={place} ref={arrive} type="button" onClick={() => onPlace(place)} data-hub-guide-place={place} style={{ appearance: 'none', font: 'inherit', cursor: 'pointer', textAlign: 'left', minWidth: 0, minHeight: PHONE_TARGET, padding: '10px 14px 11px 11px', borderRadius: 15, border: `1px dashed ${HAIR_2}`, background: C.surface, color: C.ink }}>
            <span aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, display: 'grid', placeItems: 'center', background: tint('scrim', 0.06), color: C.ink }}><PlaceIcon place={place} /></span>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 16, fontWeight: 700, lineHeight: 1.25, letterSpacing: '-0.012em' }}>{GUIDE.places.names[place]}</span>
              <span style={{ display: 'block', marginTop: 2, fontSize: 13, lineHeight: 1.4, color: C.ink2 }}>{GUIDE.places.bring[place]}</span>
            </span>
            <span data-hub-guide-tell="" style={{ minWidth: 0, fontSize: 13, fontWeight: 700, lineHeight: 1.3, color: C.teal, overflowWrap: 'anywhere' }}>{GUIDE.places.tell(agent)}</span>
          </button>
        ))}
      </div>
      <form onSubmit={send} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: '12px 0 0' }}>
        <input
          ref={arrive}
          aria-label={GUIDE.places.ownPhone}
          value={own}
          maxLength={THOUGHT_MAX}
          placeholder={phone ? GUIDE.places.ownPhone : GUIDE.places.own}
          {...WRITING}
          onChange={(event) => { setEmpty(false); onWrite(event.target.value); }}
          data-hub-guide-place={OWN_WORDS}
          style={fieldStyle({ flex: '1 1 220px', width: 'auto' })}
        />
        <HubButton kind="accent" onPress={send} style={{ minHeight: PHONE_TARGET + 6 }} data-hub-guide-own-go="">{GUIDE.places.go}</HubButton>
        <Said data-hub-guide-own-empty={empty ? '' : undefined}>{empty ? GUIDE.places.empty : null}</Said>
      </form>
    </section>
  );
}

function TopLine({ view, onBack }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: PHONE_TARGET }}>
      <HubLink onPress={onBack} size={14}>{GUIDE.thought.back}</HubLink>
      {used(view)}
    </div>
  );
}

/** What the player saw there, in their own words. */
function Say({ place, text, onWrite, onNext, arrive }) {
  const title = useId();
  const ready = text.trim() !== '';
  const next = (event) => {
    event.preventDefault();
    if (ready) onNext();
  };
  return (
    <form onSubmit={next} data-hub-guide-thought="say" style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', maxWidth: 640, margin: '0 auto', padding: '6px 0 14px' }}>
      <span aria-hidden="true" style={{ alignSelf: 'center', width: 52, height: 52, borderRadius: 15, display: 'grid', placeItems: 'center', background: tint('teal', 0.12), color: C.teal }}><PlaceIcon place={place} size={27} /></span>
      <GuideHead id={title} title={GUIDE.thought.saw[place]} lead={GUIDE.thought.lead} center size={24} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 13, borderRadius: 18, border: `1.5px dashed ${tint('teal', 0.38)}`, background: C.surface }}>
        <textarea
          ref={arrive}
          aria-labelledby={title}
          rows={2}
          value={text}
          maxLength={THOUGHT_MAX}
          placeholder={GUIDE.thought.example[place]}
          {...WRITING}
          onChange={(event) => onWrite(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) next(event); }}
          data-hub-guide-words=""
          style={fieldStyle({ fieldSizing: 'content', minHeight: 64, maxHeight: 180, background: 'transparent', border: '1px solid transparent' })}
        />
        <HubButton kind="primary" onPress={ready ? next : undefined} style={{ alignSelf: 'flex-end' }} data-hub-guide-words-go="">{GUIDE.thought.go}</HubButton>
      </div>
    </form>
  );
}

/** Three columns where there is room, else one under the other. The short line before a column is drawn only between two columns. */
const THREE_CSS = `[data-hub-guide-thought] { container-type: inline-size; }
[data-hub-guide-three] { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; align-items: center; } [data-hub-guide-joins] { display: none; }
${CONTAINER} (min-width: 760px) { [data-hub-guide-three] { grid-template-columns: minmax(0, 1fr) minmax(0, 0.86fr) minmax(0, 1.1fr); gap: 0 46px; } [data-hub-guide-joins] { display: block; } }`;

const Small = ({ children, id, color = C.ink2, style }) => <h3 id={id} style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 600, lineHeight: 1.4, color, overflowWrap: 'anywhere', ...style }}>{children}</h3>;
const Joins = () => <span aria-hidden="true" data-hub-guide-joins="" style={{ position: 'absolute', left: -36, top: '50%', width: 26, height: 2, borderRadius: 2, background: `linear-gradient(90deg, ${tint('teal', 0.15)}, ${C.teal})` }} />;

/** What this press costs, by the server's own count. */
function usesOf({ runs }) {
  if (runs === null || runs.perDay !== 2) return null;
  return runs.usedToday === 0 ? GUIDE.direction.usesOneOfTwo : GUIDE.direction.usesLast;
}

/** The thought, what the agent asks of it, and the box for the answer. */
function Shape({ plans, from, words, failed, agent, paused, onWrite, onSend, arrive, reducedMotion }) {
  const { view } = plans.read;
  const { busy } = plans.starting;
  const box = useId();
  const arrival = useArrival(3, reducedMotion);
  const [empty, setEmpty] = useState(false);
  const form = useRef(null);
  const write = (text) => {
    onWrite(text);
    setEmpty(false);
  };
  const send = async (event) => {
    event?.preventDefault?.();
    if (busy || event?.repeat) return;
    if (words.trim() === '') {
      setEmpty(true);
      return;
    }
    await plans.start({ text: words, startedFrom: from, onOut: onSend });
  };
  // The link goes as it is pressed, so it hands the focus to the button first.
  const retry = (event) => {
    form.current?.querySelector('[data-hub-guide-find]')?.focus();
    send(event);
  };
  const line = failed ? saidOf(failed) : null;
  return (
    <div data-hub-guide-thought="shape" onPointerDown={arrival.all} style={{ minWidth: 0, padding: '6px 0 14px' }}>
      <style>{THREE_CSS}</style>
      <GuideHead title={GUIDE.direction.title} center arrive={arrive} size={24} />
      <div data-hub-guide-three="" style={{ marginTop: 20 }}>
        <Arrive as="section" at={1} arrival={arrival} style={{ minWidth: 0 }}>
          <Small>{GUIDE.direction.from[from.place]}</Small>
          <p data-hub-guide-said="" style={{ display: 'flex', gap: 11, alignItems: 'flex-start', margin: 0, padding: '13px 14px', borderRadius: 13, border: `1px solid ${HAIR_2}`, background: C.surface, fontSize: 16, lineHeight: 1.45, color: C.ink }}>
            <span style={{ color: C.ink2, marginTop: 2 }}><PlaceIcon place={from.place} size={19} /></span>
            <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{from.thought}</span>
          </p>
        </Arrive>
        <Arrive as="section" at={2} arrival={arrival} style={{ position: 'relative', minWidth: 0, textAlign: 'center' }}>
          <Joins />
          <span style={{ display: 'inline-block' }}><GuideFigure size={104} alive paused={paused} reducedMotion={reducedMotion} /></span>
          <Small color={C.teal} style={{ marginBottom: 5 }}>{GUIDE.direction.asks(agent)}</Small>
          <p style={{ margin: 0, fontSize: 19, fontWeight: 700, lineHeight: 1.32, letterSpacing: '-0.014em', color: C.ink, textWrap: 'balance' }}>{GUIDE.direction.question}</p>
          <p style={{ margin: '6px 0 0', fontSize: 15, lineHeight: 1.45, color: C.ink2, textWrap: 'balance' }}>{GUIDE.direction.then}</p>
        </Arrive>
        <Arrive as="section" at={3} arrival={arrival} style={{ position: 'relative', minWidth: 0 }}>
          <Joins />
          <Small id={box}>{GUIDE.direction.title2}</Small>
          <form ref={form} onSubmit={send} data-hub-guide-direction={busy ? 'busy' : 'open'} style={{ display: 'flex', flexDirection: 'column', gap: 11, margin: 0, padding: 13, borderRadius: 16, border: `1px solid ${tint('teal', 0.4)}`, background: C.surface }}>
            {/* It can have the focus before its part is drawn, as a company the last run found is put in it: then nothing waits any more. */}
            <textarea
              ref={arrive}
              onFocus={arrival.all}
              data-hub-guide-takes={WORDS_BOX}
              aria-labelledby={box}
              rows={2}
              value={words}
              maxLength={view.directionMax ?? undefined}
              placeholder={GUIDE.direction.example}
              readOnly={busy}
              {...DIRECTING}
              onChange={(event) => write(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) send(event); }}
              data-hub-guide-direction-words=""
              style={fieldStyle({ fieldSizing: 'content', minHeight: 58, maxHeight: 180, fontSize: 17, fontWeight: 600 })}
            />
            <HubButton kind="primary" full onPress={send} aria-disabled={busy ? true : undefined} aria-busy={busy} style={{ minHeight: 48, ...(busy ? { opacity: 0.6 } : null) }} data-hub-guide-find="">{GUIDE.direction.find}</HubButton>
            {/* Both are always in the page, so a screen reader hears the line when it arrives. */}
            <div style={{ position: 'relative' }}><Said data-hub-guide-direction-empty={empty ? '' : undefined}>{empty ? GUIDE.direction.empty : null}</Said></div>
            <div role="status" data-hub-plans-start-error={line ? '' : undefined} style={line ? { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 12px', fontSize: 13, lineHeight: 1.45, color: C.ink } : { position: 'absolute' }}>
              {line ? <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{line}</span> : null}
              {line && failed.unanswered && !busy ? <HubLink onPress={retry}>{PLANS.retry}</HubLink> : null}
            </div>
          </form>
          <p data-hub-guide-uses="" style={{ margin: '9px 2px 0', fontSize: 13.5, lineHeight: 1.45, color: C.ink2 }}>{usesOf(view)}</p>
        </Arrive>
      </div>
    </div>
  );
}

/**
 * The screen over the places: the thought, or the direction it becomes.
 * @param {string} p.step             'say' or 'shape'
 * @param {object} p.from             the place, and the thought as a start is made with it
 * @param {object} p.typed            what the player typed about that place: { text, words } (GuideScope.jsx)
 * @param {object|null} p.failed      why the last start did not go through, when it was made with this very thought
 * @param {boolean} p.paused          a sheet lies over the page: the figure rests under it
 * @param {function} p.onType(part)   as they type; `onNext` on to the direction; `onSend` a start goes out with this thought
 */
export default function GuideThought({ plans, step, from, typed, failed, agent, paused, onType, onNext, onSend, onBack, arrive, reducedMotion }) {
  const { view } = plans.read;
  return (
    <div data-hub-guide-screen="" style={{ minWidth: 0, borderRadius: 18, border: `1px solid ${HAIR}`, padding: '4px 14px 8px', background: `radial-gradient(ellipse at 50% 0%, ${tint('teal', 0.07)}, transparent 60%), ${C.bg}` }}>
      <TopLine view={view} onBack={onBack} />
      {step === 'say'
        ? <Say place={from.place} text={typed.text} onWrite={(text) => onType({ text })} onNext={onNext} arrive={arrive} />
        : <Shape plans={plans} from={from} words={typed.words} failed={failed} agent={agent} paused={paused} onWrite={(words) => onType({ words })} onSend={onSend} arrive={arrive} reducedMotion={reducedMotion} />}
    </div>
  );
}
