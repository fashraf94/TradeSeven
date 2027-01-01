// src/components/Research/Notebook/NotebookParts.jsx
//
// The pieces the notebook's two forms are built from, the phone's and the desktop's: its title, the shelves, one note as a card or a row, one
// note opened, what is still unknown, and a note of the player's own. They draw what they are handed; NotebookView.jsx holds the state.
//   - src/index.css forces every <button>'s own font-size to 16px: a button's text takes its size from a span inside it.
//   - A shelf's notes are told by shape and color, and a result by its sign and color.

import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { motionToken } from '../../../theme/motion.js';
import { NOTEBOOK_COPY as COPY } from './notebookCopy.js';
import { arrive, useBox, useSaid } from './notebookHooks.js';
import { ASK, SHELVES, chipOf, countOf, footOf, isDrawn, partsOf, rowEndOf, shelfNotes, sourceOf, storyDay, tallyOf, writerOf } from './notebookModel.js';
import { linesIn } from './notebookGeometry.js';
import { EYEBROW, MONO, NB, SHELF_LOOK, tint } from './notebookTheme.js';
import { Figure, Icon, Shape } from './NotebookMarks.jsx';
import { Proof } from './NotebookPictures.jsx';

const clip = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };
const clamped = (rows) => ({ display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: rows, overflow: 'hidden' });
const heavy = { fontWeight: 800, letterSpacing: '-0.02em', textWrap: 'balance' };
/** The letters past which the words on a card are set smaller. What a record says can be 200 of them. */
const LONG = { question: 80, line: 110 };

/* ---- buttons and tabs ---- */

/** A button without a look of its own: what is in it draws it. The browser's own ring still shows where the keys are. */
export function Press({ style = null, children, ...rest }) {
  return (
    <button type="button" {...rest} style={{ appearance: 'none', boxSizing: 'border-box', margin: 0, padding: 0, border: 0, background: 'transparent', color: 'inherit', fontFamily: 'inherit', fontWeight: 'inherit', textAlign: 'left', cursor: 'pointer', ...style }}>
      {children}
    </button>
  );
}

/** A button with words, 44 px tall: outlined, or filled when it is the one thing to do (`main`). */
export function Action({ ink = null, main = false, icon = null, children, style = null, ...rest }) {
  return (
    <Press
      {...rest}
      style={{
        flex: 'none', height: main ? 50 : 44, padding: '0 16px', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, whiteSpace: 'nowrap',
        border: main ? 0 : `1.5px solid ${ink ? tint(ink, 60) : tint(NB.ink, 20)}`, background: main ? ink : tint(NB.ink, 4), color: main ? NB.bg : NB.ink, ...style,
      }}
    >
      {icon}
      <span style={{ fontSize: main ? 15.5 : 14, lineHeight: '18px', fontWeight: 700 }}>{children}</span>
    </Press>
  );
}

const Square = ({ label, onClick, children, style = null, ...rest }) => (
  <Press aria-label={label} onClick={onClick} {...rest} style={{ flex: 'none', width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', color: NB.soft, ...style }}>{children}</Press>
);

/** A row of tabs. The arrow keys move along it, and the Tab key stops once, on the one that is chosen. With another key held they are the browser's. */
function Tabs({ label, keys, chosen, onChoose, style, children }) {
  const onKeyDown = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const next = (keys.indexOf(chosen) + step + keys.length) % keys.length;
    onChoose(keys[next]);
    event.currentTarget.children[next]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} onKeyDown={onKeyDown} style={style}>
      {keys.map((key) => children(key, { role: 'tab', 'aria-selected': key === chosen, tabIndex: key === chosen ? 0 : -1, onClick: () => onChoose(key) }))}
    </div>
  );
}

/* ---- the top ---- */

/** The first of `texts` that fits the room, at `letter` pixels a letter; the last one when none does. */
const fitting = (texts, letter, room) => texts.find((text) => text.length * letter <= room) ?? texts.at(-1);

/** The title and the line under it keep to one line each: `names` and `lines` hold a shorter one for where the first does not fit. Where no name does, the title has none. */
export function Head({ names, lines, big = false, children }) {
  const [ref, room] = useBox({ w: 268, h: 42 });
  return (
    <header style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 8, height: big ? 46 : 44 }}>
      <div ref={ref} style={{ flex: 1, minWidth: 0 }}>
        <h3 style={{ margin: 0, fontSize: big ? 22 : 20, lineHeight: big ? '27px' : '24px', ...heavy, ...clip }}>{fitting([...names.map(COPY.title), COPY.titleShort], big ? 11.8 : 10.7, room.w)}</h3>
        <p data-notebook-line="" style={{ margin: '1px 0 0', fontSize: big ? 13.5 : 13, lineHeight: '17px', color: NB.soft, ...clip }}>{fitting(lines, big ? 6.8 : 6.5, room.w)}</p>
      </div>
      {children}
    </header>
  );
}

/** Plays the year again. Beside a short picture it is a sign without words. `last`: no note comes after the one it is on. */
export function FillButton({ playing, reducedMotion, last, onPress, bare = false }) {
  const says = !playing ? COPY.fill : !reducedMotion ? COPY.fillStop : last ? COPY.fillLast : COPY.fillNext;
  const sign = <Icon name={playing && !reducedMotion ? 'stop' : 'play'} />;
  if (bare) return <Square label={says} title={says} onClick={onPress} data-notebook-fill="" style={{ borderRadius: 14, border: `1.5px solid ${tint(NB.violet, 60)}`, color: NB.ink }}>{sign}</Square>;
  return <Action ink={NB.violet} icon={sign} onClick={onPress} data-notebook-fill="">{says}</Action>;
}

/** Opens a note of the player's own. `failed`: one they wrote was not saved, and waits behind it. */
export function AddButton({ onPress, failed = false, bare = false }) {
  const label = failed ? COPY.addFailedLabel : COPY.addLabel;
  const its = { onClick: onPress, 'data-notebook-add': failed ? 'failed' : '' };
  if (bare) return <Square label={label} title={label} {...its} style={{ borderRadius: 14, border: `1.5px solid ${failed ? NB.stopped : tint(NB.ink, 20)}`, color: failed ? NB.stopped : NB.ink }}><Icon name="plus" /></Square>;
  return <Action aria-label={label} ink={failed ? NB.stopped : null} icon={<Icon name="plus" />} {...its} style={{ padding: '0 14px', color: failed ? NB.stopped : NB.ink }}>{failed ? COPY.addFailed : COPY.add}</Action>;
}

/** What the pins mean; the day it is, while the year is played. */
export function Key({ line, day, tall, children = null }) {
  return (
    <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 10, height: tall ? 44 : 18 }}>
      <p data-notebook-key="" style={{ flex: 1, minWidth: 0, margin: 0, color: day ? NB.ink : NB.soft, ...(day ? { fontFamily: MONO, fontSize: tall ? 17 : 14, lineHeight: '18px', fontWeight: 700 } : { fontSize: 'clamp(12px, 3.75vw, 12.5px)', lineHeight: '16px', textWrap: 'balance', ...(tall ? {} : clip) }) }}>{day ?? line}</p>
      {children}
    </div>
  );
}

/* ---- the shelves ---- */

const PIPS = 6;                // as many as a tab has room for

/** A shelf's notes as small shapes, and a hollow one for what is still unknown. */
function Pips({ notes, shelf, ask }) {
  const { ink, shape } = SHELF_LOOK[shelf];
  const room = PIPS - (ask ? 1 : 0);
  const shown = notes.length > room ? notes.slice(0, room - 2) : notes;
  return (
    <span aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 5, height: 12 }}>
      {shown.map((note) => <Shape key={note.id} shape={shape} ink={note.state === 'stopped' ? NB.stopped : ink} hollow={note.state === 'stopped'} />)}
      {shown.length < notes.length ? <span style={{ fontFamily: MONO, fontSize: 11, lineHeight: '12px', fontWeight: 700, color: NB.soft }}>{COPY.more(notes.length - shown.length)}</span> : null}
      {ask ? <Shape shape={shape} ink={NB.faint} hollow /> : null}
    </span>
  );
}

/** The three shelves as tabs, each with its notes counted out in shapes. */
export function ShelfTabs({ notes, unknown, chosen, onChoose, tall = true }) {
  return (
    <Tabs label={COPY.shelvesLabel} keys={SHELVES} chosen={chosen} onChoose={onChoose} style={{ flex: 'none', display: 'flex', gap: 4 }}>
      {(shelf, tab) => {
        const on = shelf === chosen;
        const its = shelfNotes(notes, shelf);
        return (
          <Press
            key={shelf}
            {...tab}
            data-notebook-shelf={shelf}
            aria-label={COPY.shelfCount(COPY.shelf[shelf], its.length, its.filter((note) => note.state === 'stopped').length)}
            style={{
              position: 'relative', zIndex: on ? 2 : 1, flex: '1 1 0', minWidth: 0, height: tall ? 56 : 50, marginBottom: -1, paddingLeft: 'clamp(9px, 3vw, 11px)', overflow: 'hidden',
              borderStyle: 'solid', borderWidth: '1px 1px 0', borderColor: on ? NB.line : 'transparent', borderRadius: '14px 14px 0 0', background: on ? NB.card : tint(NB.ink, 3), color: on ? NB.ink : NB.soft,
            }}
          >
            <span style={{ display: 'block', fontSize: 'clamp(12px, 3.75vw, 13.5px)', lineHeight: '17px', fontWeight: 700, ...clip }}>{COPY.shelf[shelf]}</span>
            <span style={{ display: 'block', marginTop: tall ? 6 : 4 }}><Pips notes={its} shelf={shelf} ask={Boolean(unknown?.[shelf])} /></span>
          </Press>
        );
      }}
    </Tabs>
  );
}

const TONES = Object.freeze({ up: NB.up, down: NB.downWords, flat: NB.flat, stopped: NB.stopped, own: NB.violet });
const toneOf = (tone, shelf) => TONES[tone] ?? SHELF_LOOK[shelf].ink;

function Chip({ chip, shelf }) {
  if (!chip) return null;
  const fresh = chip.tone === 'new';
  const ink = toneOf(chip.tone, shelf);
  return <span data-notebook-chip={chip.tone} style={{ flex: 'none', padding: '2px 9px', borderRadius: 999, background: fresh ? ink : tint(ink, 14), color: fresh ? NB.bg : ink, fontSize: 12, lineHeight: '16px', fontWeight: 700, whiteSpace: 'nowrap' }}>{chip.text}</span>;
}

/** Who wrote it and how it stands, and under them where it came from: that line has the whole width, so its day is not cut. */
function Byline({ note, notebook, figures, size }) {
  return (
    <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
      <Figure by={note.by} size={size} figures={figures} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ flex: 1, minWidth: 0, ...EYEBROW, ...clip, color: SHELF_LOOK[note.shelf].ink }}>{writerOf(note)}</span>
          <Chip chip={chipOf(note, notebook.plans)} shelf={note.shelf} />
        </div>
        <div style={{ marginTop: 1, fontSize: 12.5, lineHeight: '16px', color: NB.soft, ...clip }}>{sourceOf(note, notebook)}</div>
      </div>
    </div>
  );
}

/** One line of words under a picture: its label, and what it says. A part of the picture that is pressed speaks here in its place. */
function Foot({ said, whole = false, ...rest }) {
  return <p {...rest} data-notebook-foot="" style={{ flex: 'none', margin: 0, minHeight: 18, fontSize: 13, lineHeight: '18px', ...(whole ? {} : clip) }}>{said ? <><span style={{ color: NB.soft }}>{said[0]}</span>{'\u00a0 '}<span style={{ fontWeight: 600 }}>{said[1]}</span></> : null}</p>;
}

const proofLook = (note, ring) => ({ ring, now: note.state === 'stopped' ? NB.stopped : NB.gold });

/** What nobody has found yet on this shelf, and what can find it. On a card the figure stands over it where there is room; a long question is set smaller and takes that room too. */
export function Unknown({ ask, shelf, act, figures, big = false }) {
  const [ref, room] = useBox({ w: 306, h: 250 });
  const by = { company: 'research', habits: 'archetype', plays: 'filmRoom' }[shelf];
  const long = !big && ask.question.length > LONG.question;
  // What stands over and under a question takes 90 px, and a button 58 more; the figure over one of two lines fits from 168 px, and from 226 with a button.
  const figure = big || (!long && room.h >= (act ? 226 : 168));
  const its = big ? { fontSize: 21, lineHeight: '27px' } : long ? { fontSize: 16, lineHeight: '21px', textWrap: 'pretty', ...clamped(linesIn(room.h - (act ? 148 : 90), 21, 9)) } : { fontSize: 19, lineHeight: '25px' };
  return (
    <div ref={ref} data-notebook-unknown={shelf} style={{ flex: 1, minHeight: 0, padding: big ? '24px 40px' : '6px 20px', borderRadius: 14, border: `1.6px dashed ${tint(NB.ink2, 50)}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      {figure ? <Figure by={by} size={big ? 60 : 46} figures={figures} /> : null}
      <div style={{ ...EYEBROW, flex: 'none', marginTop: big ? 16 : figure ? 11 : 0, color: NB.soft }}>{COPY.unknown}</div>
      <div data-notebook-asks="" style={{ flex: 'none', marginTop: 8, ...heavy, ...its }}>{ask.question}</div>
      <div style={{ marginTop: 7, fontSize: big ? 14.5 : 14, lineHeight: '20px', color: NB.soft, textWrap: 'balance' }}>{ask.how}</div>
      {act ? <Action ink={SHELF_LOOK[shelf].ink} onClick={act} data-notebook-act={ask.act} style={{ marginTop: 14, padding: '0 20px' }}>{COPY.act[ask.act]}</Action> : null}
    </div>
  );
}

/* ---- one note at a time, on the phone ---- */

const DOTS = 8;
const SWIPE = 44;

/** Where the card is on its shelf: a dot for each note, a hollow one for the open question. Too many, and only the words say it. */
function Places({ places, at, ink }) {
  if (places.length > DOTS) return null;
  return (
    <span aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      {places.map((place, i) => {
        const [on, ask] = [i === at, place === ASK];
        return <span key={i} style={{ boxSizing: 'border-box', width: on ? 17 : 7, height: 7, borderRadius: 4, background: on ? ink : ask ? 'transparent' : NB.faint, border: ask && !on ? `1.5px solid ${NB.faint}` : 0, opacity: on || ask ? 1 : 0.7 }} />;
      })}
    </span>
  );
}

/** A note told in words alone: as many lines of them as the room holds, and a long one set smaller. */
function InWords({ ink, children }) {
  const [ref, room] = useBox({ w: 326, h: 174 });
  const [size, leading] = children.length > LONG.line ? [17.5, 24] : [21, 29];
  return (
    <div ref={ref} style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center' }}>
      <p data-notebook-says="" style={{ margin: 0, paddingLeft: 14, borderLeft: `3px solid ${ink}`, fontSize: size, lineHeight: `${leading}px`, fontWeight: 700, letterSpacing: '-0.016em', textWrap: 'pretty', ...clamped(linesIn(room.h, leading, 8)) }}>{children}</p>
    </div>
  );
}

/** One note on its card. What a part of its picture said goes with it. */
function CardNote({ note, notebook, shelf, figures, tall }) {
  const [said, say] = useSaid(note);
  return (
    <>
      <Byline note={note} notebook={notebook} figures={figures} size={34} />
      {note.proof ? (
        <>
          <p data-notebook-says="" style={{ flex: 'none', margin: tall ? '10px 0 12px' : '7px 0 7px', fontSize: 18, lineHeight: '23px', fontWeight: 700, letterSpacing: '-0.016em', textWrap: 'balance', ...clamped(3) }}>{note.line}</p>
          <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', overflow: isDrawn(note.proof) ? 'visible' : 'hidden' }}><Proof proof={note.proof} notebook={notebook} onSay={say} rows={tall ? 3 : 2} {...proofLook(note, NB.card)} /></div>
        </>
      ) : (
        <InWords ink={SHELF_LOOK[shelf].ink}>{note.line}</InWords>
      )}
      <Foot said={said ?? footOf(note, notebook.today)} />
    </>
  );
}

/**
 * The card under the shelves: one note, or what is still unknown. It keeps one height, whatever stands in it; its picture takes the room the
 * words leave. A swipe of one finger goes on to the next one, as its buttons do. `steady`: they are there on a shelf with one note as well, or the
 * year, which goes from shelf to shelf, would take them away from whoever has the focus on them.
 */
export function NoteCard({ note, notebook, shelf, places, at, onStep, onOpen, act, figures, tall, reducedMotion, steady = false }) {
  const [from, setFrom] = useState(null);
  const { ink } = SHELF_LOOK[shelf];
  const place = note?.id ?? ASK;
  const more = places.length > 1 || steady;
  // A second finger is a pinch: what the first one began is over.
  const down = ({ isPrimary, pointerType, clientX, clientY }) => setFrom(isPrimary === false || pointerType === 'mouse' ? null : [clientX, clientY]);
  const up = (event) => {
    if (!from) return;
    const [dx, dy] = [event.clientX - from[0], event.clientY - from[1]];
    setFrom(null);
    if (more && Math.abs(dx) > SWIPE && Math.abs(dx) > 1.6 * Math.abs(dy)) onStep(dx < 0 ? 1 : -1);
  };
  const ask = notebook.unknown?.[shelf];
  return (
    <section
      role="tabpanel"
      aria-label={COPY.shelf[shelf]}
      data-notebook-card={place}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={() => setFrom(null)}
      style={{ position: 'relative', zIndex: 1, flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', boxSizing: 'border-box', padding: tall ? '14px 15px 4px' : '11px 15px 2px', border: `1px solid ${NB.line}`, borderRadius: '0 0 18px 18px', background: NB.card, touchAction: 'pan-y pinch-zoom' }}
    >
      <motion.div key={`${shelf} ${place}`} initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={motionToken('fade', { reducedMotion })} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        {note ? <CardNote note={note} notebook={notebook} shelf={shelf} figures={figures} tall={tall} />
          : ask ? <Unknown ask={ask} shelf={shelf} act={act} figures={figures} /> : <p style={{ margin: 'auto', fontSize: 14, lineHeight: '20px', color: NB.soft }}>{COPY.nothing}</p>}
      </motion.div>
      <div style={{ flex: 'none', display: 'flex', alignItems: 'center', height: 46 }}>
        {more ? (
          <>
            <Square label={COPY.before} onClick={() => onStep(-1)} data-notebook-step="-1" style={{ marginLeft: -14 }}><Icon name="back" /></Square>
            <Places places={places} at={at} ink={ink} />
            <Square label={COPY.after} onClick={() => onStep(1)} data-notebook-step="1"><Icon name="on" /></Square>
          </>
        ) : null}
        {note ? <span data-notebook-place="" style={{ fontSize: 12.5, lineHeight: '16px', color: NB.soft, whiteSpace: 'nowrap' }}>{COPY.place(at + 1, places.filter((one) => one !== ASK).length)}</span> : null}
        {note ? (
          <Press onClick={onOpen} data-notebook-open="" style={{ marginLeft: 'auto', height: 44, paddingLeft: 12, paddingRight: 2, display: 'flex', alignItems: 'center', gap: 8, color: ink }}>
            <span style={{ fontSize: 14, lineHeight: '18px', fontWeight: 700 }}>{COPY.open}</span><Icon name="on" />
          </Press>
        ) : null}
      </div>
    </section>
  );
}

/* ---- the notes as rows, on the desktop ---- */

/** A shelf's notes, one row each, and under them what is still unknown. The one that is chosen is open beside them. */
export function NoteRows({ notes, plans, ask, shelf, chosen, onPick }) {
  const { ink } = SHELF_LOOK[shelf];
  const row = { flex: 'none', width: '100%', minHeight: 44, padding: '5px 10px', marginTop: 4, borderRadius: 10, display: 'flex', alignItems: 'center', gap: 8 };
  return (
    <div data-notebook-rows={shelf} style={{ minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', display: 'flex', flexDirection: 'column', padding: '0 1px 1px' }}>
      {shelfNotes(notes, shelf).map((note) => {
        const on = note.id === chosen;
        const end = rowEndOf(note, plans);
        return (
          <Press key={note.id} aria-pressed={on} onClick={() => onPick(note.id)} data-notebook-row={note.id} style={{ ...row, border: `1px solid ${on ? tint(ink, 55) : tint(NB.ink, 8)}`, background: on ? tint(ink, 12) : 'transparent', color: note.state === 'stopped' ? NB.ink2 : NB.ink }}>
            <span style={{ flex: 1, minWidth: 0, fontSize: 13, lineHeight: '17px', fontWeight: 600, ...clamped(2) }}>{note.short}</span>
            <span style={{ flex: 'none', fontFamily: MONO, fontSize: 11.5, lineHeight: '15px', fontWeight: 700, color: toneOf(end.tone, shelf), whiteSpace: 'nowrap' }}>{end.text}</span>
          </Press>
        );
      })}
      {ask ? (
        <Press aria-pressed={chosen === ASK} onClick={() => onPick(ASK)} data-notebook-row={ASK} style={{ ...row, border: `1.5px dashed ${chosen === ASK ? ink : tint(NB.ink2, 50)}`, color: NB.soft }}>
          <span style={{ fontSize: 13, lineHeight: '17px', fontWeight: 500, ...clamped(2) }}>{ask.question}</span>
        </Press>
      ) : null}
    </div>
  );
}

/** The three shelves side by side. */
export function ShelfColumns({ notes, plans, unknown, agents, shelf: open, chosen, onPick }) {
  const who = { company: agents?.research ?? COPY.research, habits: agents?.archetype ?? COPY.archetype, plays: COPY.together };
  return (
    <div style={{ flex: '0 1 auto', minHeight: 160, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 14 }}>
      {SHELVES.map((shelf) => (
        <section key={shelf} aria-label={COPY.shelf[shelf]} data-notebook-shelf={shelf} style={{ minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: 'none', display: 'flex', alignItems: 'baseline', gap: 6, paddingBottom: 6, borderBottom: `2px solid ${SHELF_LOOK[shelf].ink}` }}>
            <h4 style={{ margin: 0, fontSize: 14.5, lineHeight: '19px', fontWeight: 800, whiteSpace: 'nowrap' }}>{COPY.shelf[shelf]}</h4>
            <span style={{ marginLeft: 'auto', minWidth: 0, fontSize: 12, lineHeight: '16px', color: NB.soft, ...clip }}>{who[shelf]}</span>
          </div>
          <NoteRows notes={notes} plans={plans} ask={unknown?.[shelf]} shelf={shelf} chosen={shelf === open ? chosen : null} onPick={(place) => onPick(shelf, place)} />
        </section>
      ))}
    </div>
  );
}

/* ---- one note, opened ---- */

const ruled = { marginTop: 14, paddingTop: 14, borderTop: `1px solid ${tint(NB.ink, 10)}` };
const title = { margin: 0, fontSize: 15, lineHeight: '20px', fontWeight: 700 };
const plain = { margin: 0, fontSize: 13.5, lineHeight: '20px', color: NB.soft, textWrap: 'pretty' };

/** What happened to a note since it was found: a dot for each day, and a violet square where it came back beside one of our plans. */
function Story({ note, today }) {
  return (
    <ol data-notebook-story="" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {note.story.map((line, i) => (
        <li key={i} style={{ position: 'relative', display: 'flex', gap: 12, paddingBottom: 12 }}>
          <span aria-hidden="true" style={{ position: 'relative', flex: 'none', width: 9 }}>
            <Shape shape={line.cameBack ? 'square' : 'dot'} ink={line.cameBack ? NB.violet : SHELF_LOOK[note.shelf].ink} style={{ position: 'absolute', left: 0, top: 5 }} />
            {i < note.story.length - 1 ? <span style={{ position: 'absolute', left: 4, top: 17, bottom: -14, width: 1, background: tint(NB.ink, 20) }} /> : null}
          </span>
          <span style={{ flex: 'none', width: 78, fontFamily: MONO, fontSize: 11.5, lineHeight: '19px', fontWeight: 500, color: NB.faint, whiteSpace: 'nowrap' }}>{storyDay(line, today)}</span>
          <span style={{ flex: 1, minWidth: 0, fontSize: 13.5, lineHeight: '19px' }}>{line.text}</span>
        </li>
      ))}
    </ol>
  );
}

/**
 * The note's own count beside others, so that a good one cannot stand alone. Its own rows are counted from its own picture; where that counts
 * nothing of the kind, such a row has the numbers it was given, and without any it is left out.
 */
function Compared({ note, part, plans }) {
  const results = (key) => note.proof.visits.filter((visit) => visit.result === key).length;
  const its = note.proof.kind === 'visits' ? { held: results('held'), fell: results('fell'), neither: results('neither') } : null;
  const rows = part.rows.map((row) => (row.own ? { ...row, ...countOf(note.proof) } : row)).filter((row) => row.of > 0);
  const others = (part.others?.rows ?? []).map((row) => (row.own ? { ...row, ...its } : row)).filter((row) => row.held + row.fell + row.neither > 0);
  const tally = tallyOf(note, plans);
  const cell = { padding: '5px 0', borderTop: `1px solid ${tint(NB.ink, 9)}` };
  const heads = [['held', NB.up, 700], ['fell', NB.downWords, 700], ['neither', NB.soft, 500], ['times', NB.soft, 500]];
  return (
    <>
      <h4 style={title}>{tally ? COPY.isItALot(tally) : part.title}</h4>
      {rows.map((row) => {
        const { n, of } = row;
        return (
          <div key={row.name} style={{ marginTop: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13, lineHeight: '17px', color: NB.soft }}><span>{row.name}</span><span style={{ fontFamily: MONO, fontWeight: 700, color: NB.ink, whiteSpace: 'nowrap' }}>{COPY.ofTotal(n, of)}</span></div>
            <div aria-hidden="true" style={{ marginTop: 4, height: 7, borderRadius: 4, background: tint(NB.ink, 7) }}><div style={{ width: `${(100 * n) / of}%`, height: 7, borderRadius: 4, background: row.own ? NB.gold : tint(NB.ink2, 62) }} /></div>
          </div>
        );
      })}
      <p style={{ margin: '11px 0 0', fontSize: 13.5, lineHeight: '19px' }}>{part.verdict}</p>
      {others.length ? (
        <>
          <h4 style={{ ...title, margin: '15px 0 7px' }}>{part.others.title}</h4>
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, tableLayout: 'fixed', fontSize: 13, lineHeight: '17px', fontVariantNumeric: 'tabular-nums' }}>
            <thead><tr><th scope="col" style={{ width: '32%', padding: '0 0 5px', textAlign: 'left', fontWeight: 500, color: NB.faint }}>{COPY.table.name}</th>{heads.map(([key]) => <th key={key} scope="col" style={{ width: '17%', padding: '0 0 5px', textAlign: 'right', fontWeight: 500, color: NB.faint }}>{COPY.table[key]}</th>)}</tr></thead>
            <tbody>
              {others.map((row) => {
                const all = { ...row, times: row.held + row.fell + row.neither };
                return <tr key={row.name}><th scope="row" style={{ ...cell, textAlign: 'left', fontWeight: row.own ? 800 : 500 }}>{row.name}</th>{heads.map(([key, ink, weight]) => <td key={key} style={{ ...cell, textAlign: 'right', fontFamily: MONO, fontWeight: weight, color: ink }}>{all[key]}</td>)}</tr>;
              })}
            </tbody>
          </table>
        </>
      ) : null}
    </>
  );
}

const TALL = Object.freeze({ visits: 232, moves: 232, years: 232, plan: 190 });

/** A picture with what it says and how it was counted under it. Words alone have no picture, and may have either of the two. */
function Shown({ note, part: { proof, line, foot, how }, notebook, short }) {
  const [said, say] = useSaid(note);
  const drawn = isDrawn(proof);
  // The line keeps its place under a picture whose parts speak, so nothing moves when the first one does.
  const under = said || foot || (drawn && proof.kind !== 'plan');
  return (
    <>
      {line ? <h4 style={{ ...title, marginBottom: 14 }}>{line}</h4> : null}
      {proof ? <div style={{ flex: 'none', height: drawn ? TALL[proof.kind] - (short ? 36 : 0) : undefined }}><Proof proof={proof} notebook={notebook} probe onSay={say} {...proofLook(note, NB.bg)} /></div> : null}
      {under ? <div style={{ marginTop: proof ? 12 : 0 }}><Foot whole said={said ?? foot} /></div> : null}
      {how ? <div style={proof || under ? ruled : null}><p style={plain}>{how}</p></div> : null}
    </>
  );
}

const TAKES = Object.freeze(['trust', 'doubt']);

/** One note, whole. A habit's parts come one at a time, and the `chosen` one is known by its title; any other note is one page. */
export function NotePage({ note, notebook, figures, onTake, chosen, onChoose, short = false }) {
  const parts = partsOf(note);
  const part = parts.find((one) => one.title === chosen) ?? parts[0] ?? null;
  const whole = { proof: note.proof, foot: footOf(note, notebook.today), how: note.how };
  return (
    <article data-notebook-note={note.id} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <Byline note={note} notebook={notebook} figures={figures} size={40} />
      <p data-notebook-says="" style={{ flex: 'none', margin: '14px 0 0', fontSize: short ? 21 : 23, lineHeight: short ? '27px' : '29px', ...heavy }}>{note.line}</p>
      {parts.length ? (
        <Tabs label={COPY.partsLabel} keys={parts.map((one) => one.title)} chosen={part.title} onChoose={onChoose} style={{ flex: 'none', display: 'flex', flexWrap: 'wrap', columnGap: 22, marginTop: 10, borderBottom: `1px solid ${tint(NB.ink, 12)}` }}>
          {(name, tab) => (
            <Press key={name} {...tab} data-notebook-part-tab={parts.find((one) => one.title === name).kind} style={{ height: 44, marginBottom: -1, borderStyle: 'solid', borderWidth: '0 0 2px', borderColor: name === part.title ? SHELF_LOOK[note.shelf].ink : 'transparent', color: name === part.title ? NB.ink : NB.soft, whiteSpace: 'nowrap' }}>
              <span style={{ fontSize: 14.5, lineHeight: '18px', fontWeight: 700 }}>{name}</span>
            </Press>
          )}
        </Tabs>
      ) : null}
      <div role={parts.length ? 'tabpanel' : undefined} aria-label={part?.title} style={{ flex: '1 0 auto', display: 'flex', flexDirection: 'column', paddingTop: 18, paddingBottom: 12 }}>
        {part?.kind === 'story' ? <Story note={note} today={notebook.today} /> : part?.kind === 'compared' ? <Compared note={note} part={part} plans={notebook.plans} />
          : <Shown key={part?.title} note={note} notebook={notebook} short={short} part={part && part.kind !== 'proof' ? { proof: part, line: part.line, how: part.how } : whole} />}
        {part ? null : <div style={whole.proof || whole.foot || whole.how ? ruled : null}><h4 style={{ ...title, marginBottom: 9 }}>{COPY.part.story}</h4><Story note={note} today={notebook.today} /></div>}
      </div>
      {onTake && note.by !== 'player' ? (
        <div role="group" aria-label={COPY.take} style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span aria-live="polite" style={{ flex: 1, minWidth: 0, fontSize: 13.5, lineHeight: '18px', color: NB.soft, textWrap: 'balance' }}>{COPY.taken[note.take] ?? COPY.take}</span>
          {TAKES.map((take) => {
            const on = note.take === take;
            return (
              <Action key={take} aria-pressed={on} onClick={() => onTake(note.id, on ? null : take)} data-notebook-take={take} style={{ borderColor: on ? NB.violet : tint(NB.ink, 20), background: on ? tint(NB.violet, 18) : 'transparent' }}>{COPY.takes[take]}</Action>
            );
          })}
        </div>
      ) : null}
    </article>
  );
}

/* ---- a note of the player's own ---- */

const OWN_LETTERS = 140;

/**
 * A few words of the player's own. It is there while its form is closed, so the words are not lost with it: they go once they are saved. A save
 * goes on without its form, and what comes back later moves nobody: only a form that is still open is done with it (`onKept`).
 * @param {((words: string) => Promise<string>) | null} p.onSave   answers with the note's id. Without it a save fails: the page took it away
 * @param {() => void} p.onSend                                    a save begins
 * @param {(failed: boolean) => void} p.onFailed                   whether words of theirs wait here that could not be saved
 */
export function OwnNote({ open, name, onSave, onSend, onKept, onFailed, onClose, big = false, reducedMotion = false }) {
  const [words, setWords] = useState('');
  const [state, setState] = useState('still');            // 'still' | 'saving' | 'failed'
  const there = useRef(open);
  useLayoutEffect(() => { there.current = open; }, [open]);
  const id = useId();
  const turn = (next) => { setState(next); onFailed(next === 'failed'); };
  const write = ({ target: { value } }) => { setWords(value); if (!value.trim()) turn('still'); };
  const save = async (event) => {
    event.preventDefault();
    const text = words.trim();
    if (!text || state === 'saving') return;
    onSend();
    turn('saving');
    let note;
    try { note = await onSave(text); } catch { turn('failed'); return; }
    setWords('');
    turn('still');
    if (there.current) onKept(note);
  };
  if (!open) return null;
  const [saving, failed] = [state === 'saving', state === 'failed'];
  const ready = words.trim() && !saving;
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 9, display: 'flex', alignItems: big ? 'center' : 'flex-end', justifyContent: 'center' }}>
      <Press aria-label={COPY.close} tabIndex={-1} onClick={onClose} data-notebook-beside="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', background: tint(NB.bg, 78), cursor: 'default' }}>{null}</Press>
      <motion.form
        role="dialog"
        aria-label={COPY.ownTitle(name)}
        tabIndex={-1}
        data-notebook-own=""
        onSubmit={save}
        initial={reducedMotion ? false : { y: 18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={motionToken('smooth', { reducedMotion })}
        style={{ position: 'relative', outline: 'none', boxSizing: 'border-box', width: big ? 460 : '100%', maxHeight: '100%', overflowY: 'auto', padding: big ? '18px 22px 22px' : '14px 16px 18px', borderRadius: big ? 22 : '22px 22px 0 0', border: `1px solid ${NB.line}`, background: NB.card }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Figure by="player" size={34} />
          <h3 style={{ flex: 1, minWidth: 0, margin: 0, fontSize: 18, lineHeight: '24px', ...heavy }}>{COPY.ownTitle(name)}</h3>
          <Square label={COPY.close} onClick={onClose} style={{ marginRight: -12, color: NB.ink }}><Icon name="close" /></Square>
        </div>
        <label htmlFor={id} style={{ display: 'block', marginTop: 10, fontSize: 14, lineHeight: '19px', fontWeight: 600 }}>{COPY.ownAsk(name)}</label>
        <textarea
          id={id}
          ref={arrive}
          rows={3}
          maxLength={OWN_LETTERS}
          value={words}
          readOnly={saving}
          onChange={write}
          style={{ display: 'block', boxSizing: 'border-box', width: '100%', height: 96, marginTop: 8, padding: '12px 14px', borderRadius: 14, border: `1.5px solid ${tint(NB.ink2, 70)}`, background: NB.bg, color: saving ? NB.soft : NB.ink, fontFamily: 'inherit', fontSize: 16, lineHeight: '23px', resize: 'none' }}
        />
        <p role={failed ? 'alert' : undefined} style={{ margin: '10px 0 0', minHeight: 19, fontSize: 13.5, lineHeight: '19px', color: failed ? NB.stopped : NB.soft }}>{failed ? COPY.ownFailed : COPY.ownAfter}</p>
        <Action main ink={NB.violet} type="submit" aria-disabled={!ready} style={{ width: '100%', marginTop: 14, opacity: ready ? 1 : 0.45, cursor: ready ? 'pointer' : 'default' }}>{saving ? COPY.ownSaving : COPY.ownSave}</Action>
      </motion.form>
    </div>
  );
}
