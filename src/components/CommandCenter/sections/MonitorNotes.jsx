// src/components/CommandCenter/sections/MonitorNotes.jsx
//
// Monitoring in tabs — THE AGENT NOTES TAB: one page a week, as a page of a notebook, with the week's note, its five market days, what the player did
// and what comes next. What is said is hub/monitorNotesModel.js's, put together by code. Nothing here can be pressed.
//   - A day with something on it says its date and what it was; an empty one is only drawn, and stays silent: it never says that there was no check.
//   - A page without a note is its days and what the player did, over the whole width.
// No effect, timer, listener or observer.

import React from 'react';
import { C, HAIR_2, tint } from '../hub/hubStyle';
import { MONITOR_COPY as M } from '../hub/monitorCopy';
import { noteOf } from '../hub/monitorNotesModel';
import { Alone, Mark, Reading, Slide, youColor } from './MonitorParts';

/** The note's own letters: a page someone wrote. */
const HAND = 'Newsreader, Georgia, "Times New Roman", serif';
/**
 * Its figures stand on the line, as high as its capitals. The value stands in two parts, as CONTAINER in MonitorParts.jsx: in one piece it is a class
 * name of Tailwind's, which reads this text, and the app's stylesheet would have a rule more with the switch off too.
 */
const FIGURES = `lining-${'nums'}`;

/** A day's ring by its mark: its edge and mark, and its ground. */
const ringOf = (mark) => ({ followed: [youColor(), tint('purple', 0.14)], check: [C.teal, 'transparent'], ended: [C.ink2, tint('scrim', 0.06)], closed: [C.ink3, 'transparent'] }[mark] ?? [HAIR_2, 'transparent']);

function Days({ days, form }) {
  const size = form.isPhone ? 30 : 34;
  return (
    <div data-hub-notes-days="" style={{ display: 'grid', gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`, gap: 6 }}>
      {days.map(({ name, mark, label }) => {
        const [color, ground] = ringOf(mark);
        const isDrawn = mark ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
        return (
          <span key={name} {...isDrawn} data-hub-notes-day={mark ?? ''} style={{ display: 'grid', justifyItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, lineHeight: 1.4, color: C.ink3 }}>
            <span style={{ width: size, height: size, borderRadius: '50%', display: 'grid', placeItems: 'center', border: `1px solid ${color}`, background: ground, color }}>{mark ? <Mark name={mark} /> : null}</span>
            {name}
          </span>
        );
      })}
    </div>
  );
}

function Part({ title, color, lines, form, ...rest }) {
  return (
    <p {...rest} style={{ margin: 0, fontSize: form.isPhone ? 13 : 14, lineHeight: 1.45, color: C.ink2, textWrap: 'pretty', overflowWrap: 'anywhere' }}>
      <strong style={{ display: 'block', marginBottom: 1, fontSize: 13, fontWeight: 600, color }}>{title}</strong>
      {lines.join(' ')}
    </p>
  );
}

function Page({ page, form }) {
  const { isPhone, isNarrow } = form;
  const { lines, sign, days, did, next } = page;
  const hasNote = lines.length > 0;
  const column = { minWidth: 0, display: 'flex', flexDirection: 'column', gap: isPhone ? 9 : 12, justifyContent: isPhone ? 'flex-start' : 'center' };
  return (
    <div style={{ position: 'relative', height: '100%', display: 'grid', gridTemplateColumns: isPhone || !hasNote ? 'minmax(0, 1fr)' : 'minmax(0, 1.55fr) minmax(0, 1fr)', alignContent: isPhone ? 'space-between' : 'stretch', gap: isPhone ? 10 : 26, padding: isPhone ? '12px 14px 12px 16px' : '18px 24px', borderRadius: 16, background: `linear-gradient(100deg, ${tint('teal', 0.08)}, ${tint('scrim', 0.03)} 45%)` }}>
      <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: 18, bottom: 18, width: 3, borderRadius: 3, background: C.teal }} />
      {hasNote ? (
        <div style={column}>
          <p data-hub-notes-note="" style={{ margin: 0, fontFamily: HAND, fontVariantNumeric: FIGURES, fontSize: isNarrow ? 16 : isPhone ? 16.5 : 21, lineHeight: isPhone ? 1.38 : 1.5, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{lines.join(' ')}</p>
          {isPhone ? null : (
            <p data-hub-notes-sign="" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 9, fontSize: 13, lineHeight: 1.4, color: C.ink3 }}>
              <span aria-hidden="true" style={{ width: 28, height: 28, flexShrink: 0, display: 'grid', placeItems: 'center' }}><span style={{ width: 6, height: 6, borderRadius: '50%', background: C.white, boxShadow: `0 0 9px 4px ${tint('teal', 0.5)}` }} /></span>
              {sign}
            </p>
          )}
        </div>
      ) : null}
      <div style={column}>
        <Days days={days} form={form} />
        {did ? <Part title={M.notes.youDid} color={youColor()} lines={did} form={form} data-hub-notes-did="" /> : null}
        {next ? <Part title={M.notes.comesNext} color={C.teal} lines={[next]} form={form} data-hub-notes-next="" /> : null}
      </div>
    </div>
  );
}

/** One week's page: `week` is its Monday, or anything else when the notes could not be read. */
export default function MonitorNotes({ week, row, panel, agent, today, form }) {
  const page = noteOf({ row, panel, agent, today, week });
  if (page === null) return <Slide form={form} title={M.tabs.notes} least={0} picture={<Alone>{M.answers.notKnown}</Alone>} />;
  return (
    <Slide form={form} title={page.title} least={null} picture={<Page page={page} form={form} />}>
      <Reading form={form} lines={[page.foot]} isStill />
    </Slide>
  );
}
