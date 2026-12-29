// src/components/CommandCenter/sections/MonitorCalendar.jsx
//
// Monitoring in tabs — THE CALENDAR TAB: one month a slide with a mark for each thing on a day, the four kinds a player can switch off, and beside
// the month (under it on a phone) what the chosen day says. What is said is hub/monitorCalendarModel.js's, and where a word has room is
// hub/monitorDrawings.js's. Nothing here reads a fact on its own.
//   - A day with something on it is a button that says its whole date and what it holds; an empty one is only drawn, and stays silent.
//   - From 880 px a day's word stands in its box (the design's change 4 of Dec 27, 2026). Under that the marks stand alone: the row of kinds over
//     the month names each of them.
//   - The box holds the room of all this month can say, so nothing moves from day to day.
// No effect, timer, listener or observer.

import React from 'react';
import { C, HAIR, tint } from '../hub/hubStyle';
import { chosenDay, chosenEvent, KINDS, monthSlideOf, switched } from '../hub/monitorCalendarModel';
import { MONITOR_COPY as M } from '../hub/monitorCopy';
import { dayWordOf, monthPlacesOf, widthOf } from '../hub/monitorDrawings';
import { Label } from '../HubParts';
import { Alone, companyColor, Mark, Reach, Said, Slide } from './MonitorParts';

// ── the kinds ───────────────────────────────────────────────────────────────

/** Each kind's mark and its color. */
const lookOf = (kind) => ({ company: ['company', companyColor()], around: ['around', C.copper], economy: ['economy', C.ink2], plan: ['check', C.teal], closed: ['closed', C.ink2] })[kind];
function KindMark({ kind, size = 15, style }) {
  const [name, color] = lookOf(kind);
  return <Mark name={name} size={size} style={{ color, ...style }} />;
}
const kindNameOf = (kind, { stock }) => (kind === 'company' ? stock : M.calendar.kinds[kind] ?? null);

/** The four kinds as buttons that switch their days on and off. On a phone two of them have a shorter word; a long company's name takes its symbol. */
function Kinds({ calendar, shown, onShown, form }) {
  const { isPhone } = form;
  const size = isPhone ? 12 : 12.5;
  const [mark, gap, side] = isPhone ? [14, 3, 4] : [15, 6, 10];
  // How far past its edge a switch is pressed on a phone. Where they need two lines, these stand as far apart: a press on one never reaches the next.
  const past = 8;
  const rest = [isPhone ? M.calendar.aroundShort : M.calendar.kinds.around, M.calendar.kinds.economy, M.calendar.kinds.plan];
  const room = (isPhone ? form.picture : form.picture - 170) - KINDS.length * (mark + gap + 2 * side) - (isPhone ? 0 : 12) - rest.reduce((sum, word) => sum + widthOf(word, size), 0);
  const own = widthOf(calendar.stock, size) <= room ? calendar.stock : calendar.symbol;
  return (
    <div role="group" aria-label={M.calendar.show} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: isPhone ? `${past}px 0` : 4, flexShrink: 0, flexBasis: isPhone ? '100%' : 'auto', marginLeft: isPhone ? -side : 0 }}>
      {KINDS.map((kind) => {
        const isOff = shown.off.includes(kind);
        const word = kind === 'company' ? own : kind === 'around' && isPhone ? M.calendar.aroundShort : M.calendar.kinds[kind];
        return (
          <button
            key={kind} type="button" aria-pressed={!isOff} aria-label={word === M.calendar.aroundShort ? M.calendar.kinds.around : undefined} onClick={() => onShown(switched(shown, kind))} data-hub-calendar-kind={kind}
            style={{ appearance: 'none', font: 'inherit', cursor: 'pointer', position: 'relative', display: 'flex', alignItems: 'center', gap, padding: `${isPhone ? 5 : 6}px ${side}px`, border: 'none', borderRadius: 99, background: 'transparent' }}
          >
            <KindMark kind={kind} size={mark} style={isOff ? { opacity: 0.4 } : null} />
            <Label size={size} weight={600} style={{ whiteSpace: 'nowrap', color: isOff ? C.ink3 : C.ink2, textDecoration: isOff ? 'line-through' : 'none' }}>{word}</Label>
            {isPhone ? <Reach under={past} /> : null}
          </button>
        );
      })}
    </div>
  );
}

// ── the month ───────────────────────────────────────────────────────────────

const groundOf = ({ events, isWeekend }) => (events.length > 0 ? tint('scrim', 0.06) : isWeekend ? 'transparent' : tint('scrim', 0.028));

function Day({ d, form, places, isChosen, style, onChoose }) {
  const { isPhone } = form;
  const { events, marks, most, only } = d;
  const word = only && places.room ? dayWordOf(only, d.isWeekend ? places.room.weekend : places.room.week) : null;
  // On a phone one mark stands beside the number, and more stand under it: beside two of them a number of two digits touched the chosen day's ring at
  // 390 px. On the narrowest phones today's one mark stands under its number too, which is wider. Their side of the number, their size and the day's
  // height are those with every kind on: a kind that is switched off leaves the month, and no other day in it moves.
  const isUnder = isPhone && (most > 1 || (form.isNarrow && d.isToday && most > 0));
  // Two and more stay clear of that ring above and below, in a day that is no higher for it: the number's line is 12 px high then, not 15, and today's
  // number, which is as light as the ring, has the smallest marks under it.
  const isClose = isPhone && most > 1;
  const size = word ? 14 : !isPhone ? 15 : most > (d.isToday ? 1 : 2) ? 10 : most > 1 ? 12 : 14;
  const needs = isUnder ? (isClose ? 16 : 17) + size * Math.ceil((most * size) / places.marks) : 0;
  const box = {
    position: 'relative', display: 'flex', flexDirection: !isPhone || isUnder ? 'column' : 'row', alignItems: isPhone ? 'center' : 'flex-start', justifyContent: isPhone ? 'center' : 'flex-start', gap: isPhone ? (isUnder ? 0 : 2) : 3,
    minWidth: 0, minHeight: isPhone ? Math.max(28, needs) : 40, padding: isPhone ? 1 : places.room ? '4px 5px' : '4px 6px', borderRadius: 9, overflow: 'hidden', background: groundOf(d), ...style,
  };
  const inside = (
    <>
      {d.isReport ? <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: companyColor(), opacity: 0.26 }} /> : null}
      <Label size={12} weight={600} style={{ position: 'relative', lineHeight: isClose ? 1 : 1.25, color: d.isToday ? C.bg : d.isPast || d.isOut || (d.isWeekend && events.length === 0) ? C.ink3 : C.ink2, ...(d.isToday ? { background: C.ink, borderRadius: 99, padding: isPhone ? '0 4px' : '0 7px', margin: isPhone ? 0 : '-1px 0 0 -2px' } : null) }}>{d.n}</Label>
      {marks.length > 0 ? (
        <span style={{ display: 'flex', flexWrap: 'wrap', gap: isPhone ? 0 : 4, ...(word ? { position: 'absolute', top: 4, right: 5 } : { position: 'relative' }), opacity: d.isPast ? 0.65 : 1 }}>
          {marks.map((kind, i) => <KindMark key={i} kind={kind} size={size} />)}
        </span>
      ) : null}
      {word ? <Label size={11.5} weight={600} style={{ position: 'relative', lineHeight: 1.15, color: d.isPast ? C.ink3 : only.kind === 'economy' || only.kind === 'closed' ? C.ink2 : C.ink }}>{word}</Label> : null}
    </>
  );
  if (events.length === 0) return <div aria-hidden="true" style={{ ...box, opacity: d.isPast || d.isOut ? 0.45 : 1 }}>{inside}</div>;
  return (
    <button
      type="button" aria-pressed={isChosen} aria-label={d.label} onClick={onChoose} data-hub-calendar-day={d.day} data-hub-inset-focus=""
      style={{ ...box, appearance: 'none', font: 'inherit', textAlign: 'left', border: 'none', cursor: 'pointer', boxShadow: isChosen ? `inset 0 0 0 2px ${C.ink}` : 'none' }}
    >
      {inside}
    </button>
  );
}

/** The month's days in weeks. The rows share the height that is left; one with a word of two lines takes a little of the others'. */
function Month({ slide, form, places, onChoose }) {
  const { isPhone } = form;
  return (
    <div data-hub-calendar-month={slide.month} style={{ display: 'grid', gridTemplateColumns: isPhone ? 'repeat(7, minmax(0, 1fr))' : 'minmax(0, 0.62fr) repeat(5, minmax(0, 1fr)) minmax(0, 0.62fr)', gridTemplateRows: `18px repeat(${slide.rows}, minmax(min-content, 1fr))`, gap: places.gap, minWidth: 0 }}>
      {slide.weekdays.map((name, i) => <span key={i} aria-hidden="true" style={{ fontSize: 12, fontWeight: 600, lineHeight: '18px', textAlign: 'center', color: C.ink3 }}>{isPhone ? name[0] : name}</span>)}
      {slide.days.map((d) => <Day key={d.day} d={d} form={form} places={places} isChosen={slide.told?.day === d.day} style={d.n === 1 ? { gridColumnStart: slide.lead + 1 } : null} onChoose={() => onChoose(d.day)} />)}
    </div>
  );
}

// ── what the chosen day says ────────────────────────────────────────────────

/** The things of one day, by their short words: one of them is said at a time. Without `onChoose` they only hold their room. */
function Switch({ events, at, onChoose }) {
  const look = (isOn) => ({ appearance: 'none', font: 'inherit', display: 'block', position: 'relative', minWidth: 0, padding: '5px 10px', border: 'none', borderRadius: 99, background: tint('scrim', isOn ? 0.17 : 0.06), color: isOn ? C.ink : C.ink2 });
  const word = (one) => <Label size={12.5} weight={600}>{one.word}</Label>;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
      {events.map((one, i) => (onChoose
        ? <button key={one.key} type="button" aria-pressed={i === at} onClick={() => onChoose(one)} data-hub-calendar-thing={one.key} style={{ ...look(i === at), cursor: 'pointer' }}>{word(one)}<Reach side={2} under={2} /></button>
        : <span key={one.key} style={look(i === at)}>{word(one)}</span>))}
    </div>
  );
}

/** One thing on its day: the date and how far it is, the thing itself, and for the newest check what it read. */
function Told({ told, calendar, form, onChoose = null }) {
  const { isPhone } = form;
  const one = told.events[told.at];
  const isAmong = told.events.length > 1;
  const kindName = kindNameOf(one.kind, calendar);
  // On a phone the kind has no line of its own, and beside the day's other things the title steps aside when its short word says the same.
  const hasTitle = !(isPhone && isAmong && one.isNamed);
  return (
    <>
      <DayLine form={form} day={told.date} beside={isPhone && one.isExpected ? `${told.when}, ${M.calendar.expected}` : told.when} />
      {isAmong ? <Switch events={told.events} at={told.at} onChoose={onChoose} /> : null}
      {!isPhone && kindName ? <p style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, lineHeight: 1.35, color: C.ink2 }}><KindMark kind={one.kind} />{one.isExpected ? `${kindName}, ${M.calendar.expected}` : kindName}</p> : null}
      {hasTitle ? <p style={{ margin: 0, fontSize: isPhone ? 15 : 16.5, fontWeight: 600, lineHeight: 1.35, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{one.title}</p> : null}
      {one.lines.length > 0 ? <p style={textStyle(form)}><Said lines={one.lines} /></p> : null}
      {one.read ? <p data-hub-calendar-read="" style={textStyle(form)}><Said lines={[one.read]} /></p> : null}
    </>
  );
}
const textStyle = ({ isPhone }) => ({ margin: 0, fontSize: isPhone ? 13 : 14, lineHeight: isPhone ? 1.42 : 1.5, color: C.ink2, textWrap: 'pretty', overflowWrap: 'anywhere' });

function DayLine({ form, day, beside = null }) {
  const { isPhone } = form;
  return (
    <p style={{ margin: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '0 8px', fontSize: isPhone ? 15 : 26, fontWeight: 700, lineHeight: isPhone ? 1.35 : 1.1, letterSpacing: isPhone ? 0 : '-0.02em', color: C.ink }}>
      {day}
      {beside ? <span style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.35, letterSpacing: 0, color: C.ink3 }}>{beside}</span> : null}
    </p>
  );
}

/**
 * The companies whose next report has no day. On a phone the name and what is said of it share a row when both fit in it. Several names have one row
 * there, whatever they need: they are cut with "…" (the approved card), and what is said of them stands whole. A name alone is never cut.
 */
function Foot({ lines, form }) {
  const { isPhone } = form;
  return lines.map(({ id, kind, isSeveral = false, lead, text }) => {
    const isShared = isPhone && lead !== null;
    const isCut = isShared && isSeveral;
    return (
      <p key={id} data-hub-calendar-foot={id} style={{ margin: 0, display: 'flex', alignItems: 'flex-start', gap: isPhone ? 6 : 8, minWidth: 0, fontSize: isPhone ? 12 : 13, lineHeight: isPhone ? 1.25 : 1.4, color: C.ink2 }}>
        <KindMark kind={kind} size={isPhone ? 13 : 15} style={{ marginTop: isPhone ? 1 : 2 }} />
        <span style={{ minWidth: 0, display: isShared ? 'flex' : 'block', flexWrap: isCut ? 'nowrap' : 'wrap', gap: '0 4px', overflowWrap: 'anywhere' }}>
          {lead ? <strong style={{ display: 'block', minWidth: 0, fontWeight: 600, color: C.ink, ...(isCut ? { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } : null) }}>{lead}</strong> : null}
          {lead ? ' ' : null}
          <span style={isCut ? { flexShrink: 0, whiteSpace: 'nowrap' } : undefined}>{text}</span>
        </span>
      </p>
    );
  });
}

/** Everything that lies in one place, the first of it to be seen: the others hold the room. */
function Stack({ gap, first, others, ...rest }) {
  const layer = { gridArea: '1 / 1', minWidth: 0, display: 'flex', flexDirection: 'column', gap };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', alignItems: 'start', minWidth: 0 }}>
      <div {...rest} style={layer}>{first}</div>
      {others.map((one, i) => <div key={i} aria-hidden="true" style={{ ...layer, visibility: 'hidden', pointerEvents: 'none' }}>{one}</div>)}
    </div>
  );
}

function DayBox({ slide, calendar, form, onChoose }) {
  const { isPhone } = form;
  const { told, empty, foot, room } = slide;
  const gap = isPhone ? 3 : 8;
  const now = told ? <Told told={told} calendar={calendar} form={form} onChoose={onChoose} /> : <><DayLine form={form} day={slide.name} />{empty ? <p style={textStyle(form)}>{empty}</p> : null}</>;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: '1fr auto', gap: isPhone ? 5 : 10, minWidth: 0, padding: isPhone ? '8px 12px' : form.width < 880 ? '16px 18px' : 14, borderRadius: isPhone ? 12 : 16, background: tint('scrim', 0.045) }}>
      <Stack gap={gap} first={now} others={room.told.map((one) => <Told key={one.events[one.at].key} told={one} calendar={calendar} form={form} />)} aria-live="polite" data-hub-calendar-told="" />
      {room.foot.length > 0 ? (
        <div style={{ paddingTop: isPhone ? 0 : 10, borderTop: isPhone || foot.length === 0 ? '1px solid transparent' : `1px solid ${HAIR}` }}>
          <Stack gap={isPhone ? 3 : 6} first={<Foot lines={foot} form={form} />} others={[<Foot key="room" lines={room.foot} form={form} />]} />
        </div>
      ) : null}
    </div>
  );
}

// ── the slide ───────────────────────────────────────────────────────────────

/**
 * One month.
 * @param {string} p.month      `YYYY-MM`, or anything else when the calendar could not be read
 * @param {object} p.calendar   calendarOf(...)'s, or null
 * @param {object} p.shown      which kinds are off and which day is chosen, for all months at once; `onShown` takes the next one
 */
export default function MonitorCalendar({ month, calendar, shown, onShown, form }) {
  if (calendar === null) return <Slide form={form} title={M.tabs.calendar} least={0} picture={<Alone>{M.answers.notKnown}</Alone>} />;
  const slide = monthSlideOf(calendar, month, shown);
  const places = monthPlacesOf(form);
  return (
    <Slide
      form={form} title={slide.title} least={null} beside={<Kinds calendar={calendar} shown={shown} onShown={onShown} form={form} />}
      picture={(
        <div style={{ display: 'grid', height: '100%', gap: places.beside, ...(form.isPhone ? { gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'minmax(min-content, 1fr) minmax(135px, auto)' } : { gridTemplateColumns: `minmax(0, 1fr) ${places.box}px` }) }}>
          <Month slide={slide} form={form} places={places} onChoose={(day) => onShown(chosenDay(shown, day))} />
          <DayBox slide={slide} calendar={calendar} form={form} onChoose={(one) => onShown(chosenEvent(shown, one))} />
        </div>
      )}
    />
  );
}
