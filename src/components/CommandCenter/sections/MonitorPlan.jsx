// src/components/CommandCenter/sections/MonitorPlan.jsx
//
// Monitoring in tabs — THE PLAN TAB'S FIVE SLIDES: the idea, the last check in three answers, what proves it wrong, the price since the follow,
// and what has built up. Each has one picture and one sentence under it; pressing something in the picture changes the sentence.
//   - What is said is hub/monitorModel.js's, where a thing stands is hub/monitorDrawings.js's. Nothing here reads a fact on its own.
//   - THE FOUR ANSWERS stand under the last check: Keep following, Check again, Stop following (which asks first), and "Was this useful?". What an
//     answer did stands in the buttons' place and takes the focus; the player's next press on one of the three, or another tab, brings the buttons back.
//   - A stored line is shown whole. Where it needs the room, the three small pictures give way: on a phone down to 44 px and no further, and the
//     open row grows for the rest.
// No effect, timer, listener or observer.

import React, { useId, useState } from 'react';
import { cssVar } from '../../../theme/cssTokens';
import { formatHubMarketDate } from '../hub/activityDates';
import { HUB_COPY, PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR, PHONE_TARGET, tint } from '../hub/hubStyle';
import { MONITOR_COPY as M } from '../hub/monitorCopy';
import { builtPlacesOf, GAUGE, pricePlacesOf, wrongPlacesOf } from '../hub/monitorDrawings';
import { besideOf, builtSlideOf, buttonsOf, checkSlideOf, doneLineOf, followedDayOf, ideaSlideOf, isKept, priceSlideOf, shortDay, wrongSlideOf } from '../hub/monitorModel';
import { stockOf } from '../hub/planBoardModel';
import { Label } from '../HubParts';
import { Act, arriveFromNowhere, arriveHere, arriveIfHere, companyColor, CONTAINER, DayAlone, Dot, Drawing, Labels, Line, longestOf, Mark, Over, Reading, Sign, Slide, standsUnder } from './MonitorParts';
import MonitorPicture from './MonitorPicture';
import MonitorReplay from './MonitorReplay';
import { Unseen } from './PlanParts';

// ── the idea ────────────────────────────────────────────────────────────────

const LEVELS = /* @__PURE__ */ Object.freeze(['thin', 'supported', 'well']);

/** The evidence level as three bars and its word. */
function Meter({ form, level, word }) {
  const lit = LEVELS.indexOf(level) + 1;
  return (
    <span data-hub-monitor-level={level} style={{ display: 'flex', alignItems: 'center', gap: 9, flexShrink: 0, flexBasis: form.isPhone ? '100%' : 'auto', minHeight: form.isPhone ? 0 : 24, fontSize: 13, fontWeight: 600, color: C.ink2 }}>
      <span aria-hidden="true" style={{ display: 'flex', gap: 3 }}>
        {LEVELS.map((id, i) => <span key={id} style={{ width: form.isPhone ? 20 : 24, height: 6, borderRadius: 3, background: i < lit ? C.teal : tint('scrim', 0.12) }} />)}
      </span>
      <span><Unseen>{M.rows.columns.research}</Unseen> {word}</span>
    </span>
  );
}

function IdeaSlide({ row, panel, form, reducedMotion, onOpenPlan }) {
  const slide = ideaSlideOf({ row, panel });
  const [chosen, setChosen] = useState(slide.first);
  // What can be asked in the picture: the parts the plan has, and the company where the row says what it sells.
  const all = slide.sells ? [...slide.parts, { id: 'company', line: slide.sells }] : slide.parts;
  const said = all.find((one) => one.id === chosen) ?? all[0] ?? null;
  const line = said?.line ?? slide.alone;
  const door = <Act form={form} word={slide.door} onPress={onOpenPlan} data-hub-monitor-act="open" />;
  return (
    <Slide
      form={form} above={slide.above} title={slide.heading} least={150}
      beside={slide.levelWord ? <Meter form={form} level={slide.level} word={slide.levelWord} /> : null}
      picture={<MonitorPicture slide={slide} form={form} chosen={said?.id ?? null} onChoose={setChosen} reducedMotion={reducedMotion} />}
    >
      {/* With nothing to say there is no box, and the button stands where it always does. */}
      {line === null ? <div style={{ display: 'flex', justifyContent: 'flex-end' }}>{door}</div> : <Reading form={form} lines={[line]} all={all.map((one) => [one.line])}>{door}</Reading>}
    </Slide>
  );
}

// ── the last check, in three answers ────────────────────────────────────────

/** A small picture with less room than this gives way: it has what the words leave it, and they are never cut. On a phone it never has less than PICTURE_LEAST. */
const GIVES_WAY = `${CONTAINER} (max-height: 27px) { [data-hub-answer-picture] > svg { display: none !important; } }`;

const box = { display: 'block', width: '100%', height: '100%' };

/** The plan's health on a gauge; no hand before the first check. */
function HealthPicture({ health, isWaiting }) {
  const hand = isWaiting ? null : GAUGE.hands[health.state] ?? null;
  const colors = [C.pos, cssVar('amber'), C.neg];
  return (
    <svg viewBox="0 0 120 78" style={box}>
      {GAUGE.arcs.map((d, i) => <path key={d} d={d} fill="none" strokeWidth={11} style={{ stroke: hand && Object.keys(GAUGE.hands)[i] === health.state ? colors[i] : tint('scrim', 0.13) }} />)}
      {hand ? <path d={`M60 66L${hand.join(' ')}`} fill="none" strokeWidth={3} strokeLinecap="round" style={{ stroke: C.ink }} /> : null}
      <circle cx={60} cy={66} r={5.5} style={{ fill: hand ? C.ink : C.ink3 }} />
    </svg>
  );
}

/** The idea's parts, each with a check or a question: two joined ones, one alone, or none. */
function PartsPicture({ parts }) {
  const places = parts.length === 2 ? [34, 86] : [60];
  return (
    <svg viewBox="0 0 120 78" style={box}>
      {parts.length === 2 ? <path d="M54 40H66" fill="none" strokeWidth={3} style={{ stroke: tint('scrim', 0.2) }} /> : null}
      {parts.map((part, i) => {
        const [x, color] = [places[i], part.open ? cssVar('amber') : C.teal];
        return (
          <g key={part.id} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: color }}>
            <circle cx={x} cy={40} r={20} strokeWidth={3} strokeDasharray={part.open ? '5 5' : undefined} style={{ fill: tint(part.open ? 'amber' : 'teal', 0.12) }} />
            <path d={part.open ? `M${x - 6} 35a6 6 0 1 1 10 4.4c-2.4 2-4 3-4 6M${x} 51v.2` : `M${x - 9} 41l6 6 12-13`} strokeWidth={part.open ? 3.6 : 4} />
          </g>
        );
      })}
    </svg>
  );
}

/** A price that is being watched: its last stretch is dotted until something was found on it. The same for every archetype. */
function WatchPicture({ isFound }) {
  return (
    <svg viewBox="0 0 120 78" fill="none" strokeLinecap="round" strokeLinejoin="round" style={box}>
      <path d="M8 66Q60 48 112 34" strokeWidth={2} strokeDasharray="4 5" style={{ stroke: tint('scrim', 0.3) }} />
      <path d="M8 54L26 42L38 46L56 28L68 32L80 18" strokeWidth={3} style={{ stroke: C.gold }} />
      <path d="M80 18L92 32L104 16" strokeWidth={isFound ? 3 : 2.5} strokeDasharray={isFound ? undefined : '2 6'} style={{ stroke: isFound ? C.gold : tint('gold', 0.55) }} />
      {isFound ? <circle cx={104} cy={16} r={6} style={{ fill: C.gold }} /> : null}
    </svg>
  );
}

/** The least height of a small picture on a phone, where the open row grows for what is left: the hand on the gauge matters most when a plan is strained. */
const PICTURE_LEAST = 44;

/** The three cards share their rows, so their words stand on one line however long a question is. What belongs to the picture, and the door, stand under it; on a phone last. */
const cardsOf = (form, cards) => <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cards.length}, minmax(0, 1fr))`, gridTemplateRows: `minmax(${form.isPhone ? PICTURE_LEAST : 0}px, 1fr) repeat(3, auto)`, columnGap: form.isPhone ? 7 : 12, height: '100%', minHeight: form.isPhone ? 0 : 132 }}>{cards}</div>;
const cardOf = (form, isChosen = false) => ({ position: 'relative', display: 'grid', gridRow: '1 / -1', gridTemplateRows: 'subgrid', gridTemplateColumns: 'minmax(0, 1fr)', justifyItems: 'center', alignItems: 'center', rowGap: 4, minWidth: 0, minHeight: 0, padding: form.isNarrow ? '8px 2px 6px' : form.isPhone ? '8px 5px 6px' : '12px 12px 10px', borderRadius: 16, textAlign: 'center', background: tint('scrim', isChosen ? 0.065 : 0.03), border: `1px solid ${isChosen ? tint('scrim', 0.26) : HAIR}` });
const underRow = (form) => (form.isPhone ? 4 : 2);
const doorOf = (form) => (form.isPhone ? 36 : 38);

/** What a card says: what its picture stands for, its question and its word. With no `ids` they are the unseen copy that keeps their room. */
function AnswerWords({ form, answer, says, ids = null }) {
  const mark = ids ? '' : null;
  // "Closer to it" is the longest word the drawing has at its one size.
  const isLong = (answer.say?.length ?? 0) > 12;
  const size = form.isNarrow ? 13.5 : form.isPhone ? (isLong ? 14 : 15.5) : isLong ? 16 : 19;
  return (
    <>
      {says ? <span id={ids?.under} aria-hidden="true" data-hub-answer-under={mark} style={{ gridRow: underRow(form), alignSelf: form.isPhone ? 'start' : 'center', fontSize: 12, fontWeight: 600, lineHeight: '16px', color: C.ink2 }}>{says}</span> : null}
      <span id={ids?.ask} aria-hidden="true" style={{ gridRow: 3, alignSelf: 'start', fontSize: form.isNarrow ? 12 : form.isPhone ? 12.5 : 13, lineHeight: 1.35, color: C.ink2 }}>{answer.ask}</span>
      {answer.say ? (
        <span id={ids?.say} aria-hidden="true" style={{ gridRow: form.isPhone ? 2 : 4, alignSelf: 'start', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: form.isPhone ? '2px 4px' : '2px 9px' }}>
          <strong data-hub-answer-says={mark} style={{ fontSize: size, fontWeight: 700, lineHeight: 1.3, color: C.ink, overflowWrap: 'anywhere' }}>{answer.say}</strong>
          <Labels labels={answer.labels ?? []} isSmall={form.isPhone} mark={mark} />
        </span>
      ) : null}
    </>
  );
}

/**
 * One answer. The whole card is one button that lies over its words, so a door inside the card stays a button of its own; a screen reader gets the
 * question, the word and what the picture says from the button.
 */
function Answer({ form, answer, isChosen, onChoose, picture, says = null, children = null }) {
  const id = useId();
  const [ask, say, under] = ['ask', 'say', 'under'].map((name) => `${id}${name}`);
  return (
    <div data-hub-answer={answer.id} style={cardOf(form, isChosen)}>
      <span data-hub-answer-picture="" aria-hidden="true" style={{ gridRow: 1, containerType: 'size', width: '100%', height: '100%', maxHeight: form.isPhone ? 72 : 134 }}>{picture}</span>
      <AnswerWords form={form} answer={answer} says={says} ids={{ ask, say, under }} />
      <button type="button" aria-pressed={isChosen} aria-labelledby={answer.say ? `${ask} ${say}` : ask} aria-describedby={says ? under : undefined} onClick={onChoose} data-hub-answer-press={answer.id} style={{ appearance: 'none', cursor: 'pointer', position: 'absolute', inset: 0, border: 'none', borderRadius: 16, background: 'transparent' }} />
      {children}
    </div>
  );
}

/** The cards' words once more, for the slide to keep their room by: the least they need, at every width and in every font. The picture's place is there, empty: the card's own edge counts in its row. */
const roomOf = (form, answers) => cardsOf(form, answers.map(({ one, says }) => (
  <div key={one.id} style={cardOf(form)}>
    <span style={{ gridRow: 1 }} />
    <AnswerWords form={form} answer={one} says={says} />
    {one.replay ? <span style={{ gridRow: underRow(form), height: doorOf(form) }} /> : null}
  </div>
)));

/** The door to the replay, in the third answer's card and over the button that is the whole card. It takes the focus when the player comes back. */
function Door({ form, isBack, onPress }) {
  const { isPhone, isNarrow } = form;
  return (
    <button ref={isBack ? arriveHere : undefined} type="button" aria-label={isPhone ? M.replay.open : undefined} onClick={onPress} data-hub-replay-door="" style={{ appearance: 'none', font: 'inherit', cursor: 'pointer', position: 'relative', zIndex: 1, gridRow: underRow(form), display: 'flex', alignItems: 'center', gap: isNarrow ? 3 : isPhone ? 5 : 7, minHeight: doorOf(form), padding: isNarrow ? '6px 9px 6px 6px' : isPhone ? '6px 13px 6px 9px' : '7px 16px 7px 12px', border: 'none', borderRadius: 99, background: C.gold, color: C.bg, whiteSpace: 'nowrap' }}>
      <Sign name="play" size={isNarrow ? 14 : 17} />
      <Label size={isNarrow ? 12.5 : isPhone ? 13 : 13.5} weight={700}>{isPhone ? M.replay.openShort : M.replay.open}</Label>
    </button>
  );
}

/** The health's own words under its gauge, and what they were when the check changed them. */
function HealthWords({ health }) {
  if (!health.words && !health.was) return null;
  return <><Unseen>{M.answers.health}</Unseen> {[health.words, health.was].filter(Boolean).join(HUB_COPY.sep)}</>;
}

/** "Was this useful?": two buttons; right after one, that it is saved; and later, the word that was chosen. The first one given stands. */
function Useful({ form, mark, isSaved, isWaiting, onMark }) {
  const words = { useful: M.act.useful, not_useful: M.act.notUseful };
  const line = { fontSize: 13, lineHeight: 1.35, color: C.ink2 };
  return (
    <div role="group" aria-label={M.act.wasUseful} data-hub-monitor-useful={isSaved ? 'saved' : mark.given ?? 'asks'} style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, flexShrink: 0, minHeight: form.isPhone ? PHONE_TARGET : 34 }}>
      {isSaved
        ? <span ref={arriveFromNowhere} tabIndex={-1} style={{ ...line, color: C.ink, outline: 'none' }}>{M.act.saved}</span>
        : <span style={{ ...line, flex: form.isPhone ? '1 1 auto' : 'none' }}>{M.act.wasUseful}</span>}
      {!isSaved && mark.given ? <strong style={{ ...line, fontWeight: 600, color: C.ink }}>{words[mark.given]}</strong> : null}
      {!isSaved && !mark.given ? Object.keys(words).map((id) => <Act key={id} form={form} word={words[id]} isWaiting={isWaiting} onPress={() => onMark(id)} data-hub-monitor-act={id} style={{ minHeight: form.isPhone ? PHONE_TARGET : 34, padding: '5px 12px', flex: 'none', whiteSpace: 'nowrap' }} />) : null}
    </div>
  );
}

/**
 * @param {string} p.answer      which of the three is said under them
 * @param {function} p.onAnswer  the player asks for another one
 * @param {string} p.archetype   the archetype as a sentence names it
 * @param {string} p.today       the market date in New York
 * @param {object} p.replay      whether the replay is open, and how it opens, closes and is paused
 */
function CheckSlide({ row, panel, monitor, monitoring, form, agent, archetype, today, answer, onAnswer, replay, reducedMotion, onOpenPlan, onNewIdea }) {
  const slide = checkSlideOf({ row, panel, archetype, today });
  const chosen = slide.answers.find((one) => one.id === answer) ?? slide.answers[0];
  // Before a stop: null, "asks", or "stays" once the player chose to go on, when the focus goes back to where they pressed.
  const [stop, setStop] = useState(null);
  const question = useId();
  // What the last answer did, or why it was refused: the hook holds it until the player reads on (`heard`).
  const { done, error, gone, busy } = monitor;
  const isWaiting = busy !== null;
  const doneLine = done !== null ? doneLineOf(done, { panel, stock: stockOf(row), agent }) : null;
  const refused = gone ? M.answers.updateGone : error !== null ? error.message ?? (error.network ? PLANS.notice.dropped : M.notLoaded) : null;
  const act = (op, more) => () => { setStop(null); monitoring.answer({ op, ...more }); };
  // The question stays while its answer is out, so the focus does; a refused stop puts it back where the player pressed.
  const stops = async () => setStop(await monitoring.answer({ op: 'stop' }) ? null : 'stays');
  const press = { keep: act('keep'), again: act('again'), stop: () => setStop('asks'), why: onOpenPlan, newIdea: onNewIdea };
  const choose = (id) => () => { setStop(null); monitoring.heard(); onAnswer(id); };
  const isAsking = stop === 'asks' && panel.actions.stop;
  // The line of an answer that was kept stands where the buttons were; a plan that ended with it has two others, which stay.
  const buttons = doneLine !== null && isKept(done) && panel.ended === null ? [] : buttonsOf(panel);
  const saysOf = (one) => [...one.lines, ...(one.id === 'wrong' ? besideOf(panel, agent) : []).map((text) => ({ lead: null, text }))];
  const all = slide.answers.map(saysOf);
  const lines = isAsking ? [{ lead: null, text: PLANS.page.stopAsks }] : doneLine !== null || refused !== null ? [{ lead: null, text: doneLine ?? refused }] : saysOf(chosen);
  // The box as it stood with its buttons: under two lines of text, or beside one.
  const keeps = buttons.length > 0 || isAsking ? 0 : form.isPhone ? 109 : standsUnder(form, all) ? 88 : 60;
  const pictures = {
    wrong: (one) => ({ picture: <HealthPicture health={one.health} isWaiting={one.mood === 'waits'} />, says: one.health.words || one.health.was ? <HealthWords health={one.health} /> : null }),
    truer: (one) => ({ picture: <PartsPicture parts={one.parts} />, says: one.count }),
    worth: (one) => ({ picture: <WatchPicture isFound={one.isFound} />, says: null }),
  };
  const cards = slide.answers.map((one) => ({ one, ...pictures[one.id](one) }));
  const holds = standsUnder(form, all) ? { title: slide.title, head: slide.mark && !form.isPhone ? 34 : 0, room: roomOf(form, cards), lines: longestOf(all), under: form.isPhone ? 52 + (slide.mark ? 50 : 0) : 48 } : null;
  if (replay.isOpen) return <MonitorReplay ref={replay.pauses} row={row} panel={panel} monitor={monitor} monitoring={monitoring} form={form} holds={holds} reducedMotion={reducedMotion} onClose={replay.close} />;
  const opens = () => { choose('worth')(); replay.open(); };
  const useful = slide.mark ? <Useful form={form} mark={slide.mark} isSaved={done?.op === 'mark'} isWaiting={isWaiting} onMark={(mark) => act('mark', { mark })()} /> : null;
  return (
    <Slide
      form={form} title={slide.title} least={null} beside={form.isPhone ? null : useful}
      holds={holds}
      picture={(
        <div data-hub-answers={form.isPhone ? 'phone' : 'wide'} style={{ height: '100%' }}>
          <style>{GIVES_WAY}</style>
          {cardsOf(form, cards.map(({ one, picture, says }) => <Answer key={one.id} form={form} answer={one} isChosen={one === chosen} onChoose={choose(one.id)} picture={picture} says={says}>{one.replay ? <Door form={form} isBack={replay.isBack} onPress={opens} /> : null}</Answer>))}
        </div>
      )}
    >
      <Reading form={form} lines={lines} all={all} isHeld keeps={keeps} arrive={doneLine !== null ? arriveIfHere : undefined} saidId={question}>
        {isAsking || buttons.length > 0 ? (
          <div style={{ display: 'flex', gap: form.isPhone ? 6 : 8, flex: form.isPhone ? '1 0 100%' : 'none', minWidth: 0 }}>
            {isAsking ? (
              <>
                <Act form={form} word={PLANS.page.keep} isFirst isWaiting={isWaiting} onPress={() => setStop('stays')} ref={arriveHere} aria-describedby={question} data-hub-monitor-act="stays" />
                <Act form={form} word={PLANS.page.stop} isWaiting={isWaiting} onPress={stops} aria-describedby={question} data-hub-monitor-act="stops" />
              </>
            ) : buttons.map(({ id, word, primary }) => <Act key={id} form={form} word={word} isFirst={primary} isWaiting={isWaiting} onPress={press[id]} ref={id === 'stop' && stop === 'stays' ? arriveHere : undefined} data-hub-monitor-act={id} />)}
          </div>
        ) : null}
      </Reading>
      {form.isPhone ? useful : null}
    </Slide>
  );
}

// ── what proves it wrong ────────────────────────────────────────────────────

function WrongPicture({ slide, places, form }) {
  const { y, start, end, today, count, line, past, ahead, open, width } = places;
  const big = { display: 'block', fontSize: 14, fontWeight: 600, lineHeight: '18px', color: C.ink };
  const dot = form.isPhone ? 3.6 : 5.2;
  return (
    <>
      <Drawing width={width} height={places.height}>
        {open ? <Line d={`M${open[0]} ${y}H${open[1]}`} color={tint('scrim', 0.28)} width={2} dash="2 9" /> : null}
        <Line d={ahead} color={tint('scrim', 0.28)} width={dot} />
        <Line d={past} color={C.teal} width={dot} />
        {line[1] > line[0] ? <Line d={`M${line[0]} ${y}H${line[1]}`} color={C.teal} width={3} /> : null}
        {start ? <Dot x={start.x} y={y} r={7} color={C.teal} /> : null}
        {end ? <Dot x={end.x} y={y} r={13} color={slide.end.kind === 'ended' ? C.ink3 : companyColor()} /> : null}
        {today ? <Dot x={today.x} y={y} r={6} color={C.ink} edge={C.surface} /> : null}
      </Drawing>
      {count ? (
        <Over drawing={places} x={count.x} y={y} by={-16} isAbove data-hub-monitor-count="" style={{ whiteSpace: 'nowrap' }}>
          <strong style={{ display: 'block', fontSize: form.isPhone ? 34 : 46, fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.02em', color: C.ink }}>{slide.count.days}</strong>
          <span style={{ display: 'block', fontSize: 14, lineHeight: '18px' }}>{slide.count.unit}</span>
        </Over>
      ) : null}
      {start ? <Over drawing={places} x={Math.max(0, start.x - 7)} y={y} by={26} isAfter><span style={big}>{M.wrong.followed}</span>{formatHubMarketDate(slide.start)}</Over> : null}
      {today ? <Over drawing={places} x={today.label} y={y} by={9}>{M.wrong.today}</Over> : null}
      {end ? (
        <Over drawing={places} x={end.isLast ? Math.min(width, end.x + 13) : Math.max(76, Math.min(end.x, width - 76))} y={y} by={end.isLast ? 26 : -20} isBefore={end.isLast} isAbove={!end.isLast} most={Math.max(120, width - 116)}>
          {slide.end.label ? <span style={big}>{slide.end.label}</span> : null}{slide.end.under}
        </Over>
      ) : null}
    </>
  );
}

function WrongSlide({ row, panel, form, today }) {
  const slide = wrongSlideOf({ row, panel, today });
  const places = wrongPlacesOf(slide, form);
  return (
    <Slide form={form} title={slide.title} least={150} picture={places ? <WrongPicture slide={slide} places={places} form={form} /> : null}>
      <Reading form={form} lines={slide.lines} />
    </Slide>
  );
}

// ── the price since the follow ──────────────────────────────────────────────

function PricePicture({ slide, form, at, onPick }) {
  const places = pricePlacesOf(slide, form);
  const { width, height, top, foot, left, right } = places;
  const chosen = places.placeOf(at);
  const colors = { stock: companyColor(), fund: C.ink3 };
  /** Where on the chart `el` a pointer is, and how large the chart stands, in px of the screen. */
  const placeOn = (el, event) => { const box = el.getBoundingClientRect(); return { across: event.clientX - box.left, down: event.clientY - box.top, wide: box.width, high: box.height }; };
  const under = (event) => { const { across, wide } = placeOn(event.currentTarget, event); return places.dayAt(across / (wide || 1)); };
  // The marks of checks a few days apart lie over each other: a press means the one it is nearest to. One by keys has no place, and means its own.
  const checkOf = (event, own) => (event.detail === 0 ? own : places.checkAt(placeOn(event.currentTarget.parentElement, event)));
  return (
    <div
      data-hub-monitor-price="" style={{ position: 'absolute', inset: 0, touchAction: 'pan-x pan-y' }}
      onPointerMove={(event) => { if (event.pointerType === 'mouse' && event.buttons === 0) onPick(under(event), true); }}
      onClick={(event) => onPick(under(event), false)}
    >
      <Drawing width={width} height={height}>
        {places.scale.map((one) => <Line key={one.text} d={`M${left} ${one.y}H${right}`} color={tint('scrim', one.isZero ? 0.2 : 0.06)} width={1} />)}
        {places.fund ? <Line d={places.fund} color={colors.fund} width={2} /> : null}
        <Line d={places.stock} color={colors.stock} width={2.4} />
        {['fund', 'stock'].flatMap((id) => places.dots[id].map((one) => <Dot key={`${id}${one.x}`} x={one.x} y={one.y} r={3} color={colors[id]} />))}
        <Line d={`M${chosen.x} ${top}V${foot}`} color={tint('scrim', 0.35)} width={1} />
        {places.marks.map((one) => <Dot key={one.at} x={one.x} y={one.y} r={6} color={C.teal} edge={C.surface} />)}
        {chosen.y === null ? null : <Dot x={chosen.x} y={chosen.y} r={4.5} color={C.white} />}
      </Drawing>
      {places.scale.map((one) => <Over key={one.text} drawing={places} x={left - 7} y={one.y} by={-8} isBefore style={{ whiteSpace: 'nowrap' }}>{one.text}</Over>)}
      {places.days.map((one) => <Over key={one.at} drawing={places} x={one.x} y={height} by={-18} isAfter={one.anchor === 'start'} isBefore={one.anchor === 'end'} style={{ whiteSpace: 'nowrap' }}>{shortDay(slide.series[one.at].day)}</Over>)}
      {places.names.map((one) => <Over key={one.id} drawing={places} x={right + 10} y={one.y} by={-9} isAfter style={{ whiteSpace: 'nowrap', fontSize: form.isPhone ? 12.5 : 14, lineHeight: '18px', fontWeight: one.id === 'stock' ? 700 : 600, color: one.id === 'stock' ? C.ink : C.ink2 }}>{one.text}</Over>)}
      {places.marks.map((one) => (
        <button
          key={one.at} type="button" aria-pressed={one.at === at} aria-label={formatHubMarketDate(slide.series[one.at].day)} data-hub-monitor-mark={slide.series[one.at].day}
          onClick={(event) => { event.stopPropagation(); onPick(checkOf(event, one.at), false); }}
          style={{ appearance: 'none', cursor: 'pointer', position: 'absolute', left: `${(one.x / width) * 100}%`, top: `${(one.y / height) * 100}%`, transform: 'translate(-50%, -50%)', width: form.isPhone ? PHONE_TARGET : 30, height: form.isPhone ? PHONE_TARGET : 30, padding: 0, borderRadius: '50%', border: 'none', background: 'transparent' }}
        />
      ))}
    </div>
  );
}

function PriceSlide({ row, panel, form }) {
  const slide = priceSlideOf({ row, panel });
  // The day the player is on; the newest until they move.
  const [picked, setPicked] = useState({ at: null, isStill: false });
  if (!slide.isShown) return <Slide form={form} title={slide.title} least={120} picture={<DayAlone day={followedDayOf(panel)} form={form} />}><Reading form={form} lines={[{ lead: null, text: slide.line }]} /></Slide>;
  const last = slide.series.length - 1;
  const at = Math.min(picked.at ?? last, last);
  // Against what was picked last, drawn yet or not: a press that comes right after a move of the mouse stays. The newest day is no pick: the line goes on with the days to come.
  const pick = (day, isStill) => setPicked((now) => { const to = day === last ? null : day; return to === now.at && isStill === now.isStill ? now : { at: to, isStill }; });
  return (
    <Slide form={form} title={slide.title} least={140} picture={<PricePicture slide={slide} form={form} at={at} onPick={pick} />}>
      <Reading form={form} lines={slide.lineAt(at)} all={[longestOf(slide.series.map((_, i) => slide.lineAt(i)))]} isStill={picked.isStill} />
    </Slide>
  );
}

// ── what has built up ───────────────────────────────────────────────────────

function BuiltPicture({ slide, form, chosen, onChoose }) {
  const places = builtPlacesOf(slide, form);
  const { width, height, y, levels, line, foot } = places;
  const size = form.isPhone ? 32 : 34;
  return (
    <>
      <Drawing width={width} height={height}>
        {levels.map((one) => <Line key={one.id} d={`M${places.rules} ${one.y}H${width}`} color={tint('scrim', 0.08)} width={1} />)}
        <path d={`M${line[0]} ${y}H${line[1]}V${foot}H${line[0]}Z`} style={{ fill: tint('teal', 0.09) }} />
        <Line d={`M${line[0]} ${y}H${line[1]}`} color={C.teal} width={2.4} />
        {line[1] < width ? <Line d={`M${line[1]} ${y}H${width}`} color={tint('teal', 0.4)} width={2} dash="2 7" /> : null}
      </Drawing>
      {/* On a phone a level's name stands over its line; the plan's own, whose line has the marks on it, clear of them. */}
      {levels.map((one) => <Over key={one.id} drawing={places} x={places.names ?? width} y={one.y} by={places.names ? -9 : one.y !== y ? -19 : places.isAbove ? 24 : -39} isBefore style={{ whiteSpace: 'nowrap', fontSize: form.isPhone ? 12 : 13.5, lineHeight: '18px' }}>{M.idea.levels[one.id]}</Over>)}
      {places.marks.map(({ mark, at, x }) => {
        const [isOn, color] = [at === chosen, { followed: cssVar('purple'), check: C.teal, ended: C.ink3 }[mark.kind]];
        return (
          <React.Fragment key={mark.day + mark.kind}>
            <Over drawing={places} x={x} y={y} by={places.isAbove ? -24 : 24} isAbove={places.isAbove} style={{ whiteSpace: 'nowrap', ...(isOn ? { color: C.ink, fontWeight: 600 } : null) }}>{mark.words}</Over>
            <button
              type="button" aria-pressed={isOn} aria-label={mark.label} onClick={() => onChoose(at)} data-hub-monitor-mark={mark.day}
              style={{ appearance: 'none', cursor: 'pointer', position: 'absolute', left: `${(x / width) * 100}%`, top: `${(y / height) * 100}%`, transform: 'translate(-50%, -50%)', width: 44, height: 44, padding: 0, border: 'none', borderRadius: '50%', background: 'transparent', display: 'grid', placeItems: 'center' }}
            >
              <span aria-hidden="true" style={{ width: size, height: size, borderRadius: '50%', display: 'grid', placeItems: 'center', border: `2px solid ${color}`, background: isOn ? color : C.surface, color: isOn ? C.bg : color, boxShadow: isOn ? `0 0 0 5px ${tint({ followed: 'purple', check: 'teal', ended: 'scrim' }[mark.kind], 0.26)}` : 'none' }}>
                <Mark name={mark.kind} weight={2.3} />
              </span>
            </button>
          </React.Fragment>
        );
      })}
    </>
  );
}

function BuiltSlide({ row, panel, form }) {
  const slide = builtSlideOf({ row, panel });
  const [picked, setPicked] = useState(null);
  if (!slide.isShown) return <Slide form={form} title={slide.title} least={120} picture={null}>{slide.line === null ? null : <Reading form={form} lines={[{ lead: null, text: slide.line }]} />}</Slide>;
  const chosen = Math.min(picked ?? slide.marks.length - 1, slide.marks.length - 1);
  return (
    <Slide form={form} title={slide.title} least={150} picture={<BuiltPicture slide={slide} form={form} chosen={chosen} onChoose={setPicked} />}>
      <Reading form={form} lines={slide.marks[chosen].lines} all={[longestOf(slide.marks.map((mark) => mark.lines))]} />
    </Slide>
  );
}

/** The Plan tab's slide by its id (hub/monitorModel.js planSlidesOf). */
export default function MonitorPlan({ id, ...rest }) {
  const Own = { idea: IdeaSlide, check: CheckSlide, wrong: WrongSlide, price: PriceSlide, built: BuiltSlide }[id];
  return <Own {...rest} />;
}
