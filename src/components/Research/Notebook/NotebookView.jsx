// src/components/Research/Notebook/NotebookView.jsx
//
// THE NOTEBOOK ON ONE STOCK, as a view of the stock's page. It draws the notebook it is handed (notebookModel.js says what is in one) and
// reads and writes nothing itself: what the player does goes out through `onDig`, `onChart`, `onAddNote` and `onTake`. Nothing imports it yet.
//
//   the phone     one note at a time: the year with its pins, the three shelves as tabs, and one card that keeps its height. "Open" lays the
//                 whole note over the notebook. On a short screen the parts come closer together, so that all of it still shows at once.
//   the desktop   two pages: the notebook on the left with every note as a row, the one that is chosen open on the right.
//
// The form hangs on the room it has, not on the device. A place on a shelf is a note's id, or ASK for what is still unknown there, so a note
// that comes in or moves takes nobody anywhere else.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { motionToken } from '../../../theme/motion.js';
import { NOTEBOOK_COPY as COPY } from './notebookCopy.js';
import { dayText, fillAt, fillOf, keyOf, notebookOn, openingShelf, placesOn, readable, shownPrices, subtitlesOf, titleName } from './notebookModel.js';
import { NB, PAPER, tint } from './notebookTheme.js';
import { Icon } from './NotebookMarks.jsx';
import { arrive, useBox, useKeptFocus, useLessMotion, useSettle, useYearPlay } from './notebookHooks.js';
import { YearPicture } from './NotebookPictures.jsx';
import { AddButton, FillButton, Head, Key, NoteCard, NotePage, NoteRows, OwnNote, Press, ShelfColumns, ShelfTabs, Unknown } from './NotebookParts.jsx';

/** Two pages from this much room on; under it, the phone's form. From ROOMY its buttons have words, from COLUMNS its shelves stand side by side. */
const SPREAD = 820;
const ROOMY = 880;
const COLUMNS = 1040;
/** The picture's height on two pages: what a shelf of five rows leaves it, so that it stays as it is from one shelf to the next. */
const pictureTall = (room) => Math.max(150, Math.min(340, room.h - (room.w >= COLUMNS ? 394 : 418)));
/** Under this height the phone's parts come closer together, and under LEAST it scrolls. A phone narrower than BARE needs its room for words. */
const TALL = 660;
const LEAST = 532;
const BARE = 384;

/** What scrolls takes the focus of a press on its empty parts, so that the keys scroll it and Escape is heard. The Tab key passes it by. */
const scrolls = { outline: 'none', overflowY: 'auto', overflowX: 'hidden', WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' };
/** Words for a screen reader alone. */
const unseen = { position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' };

/**
 * @param {object} p.notebook                          notebookModel.js, A NOTEBOOK: the same object as long as nothing in it changes
 * @param {boolean} [p.reducedMotion]                  the page's own answer; without it, the device's
 * @param {{ research?: (size: number) => React.ReactNode, archetype?: (size: number) => React.ReactNode }} [p.figures]   the app's own figures
 * @param {(() => void) | null} [p.onDig]              opens Dig Deeper on this stock; without it no button is drawn
 * @param {(() => void) | null} [p.onChart]            shows the Chart
 * @param {((words: string) => Promise<string>) | null} [p.onAddNote]   saves the player's own note and answers with its id. It has to fail when it
 *                                                     could not, or took too long: until it answers no other one can be written. What is written
 *                                                     waits here, and goes with this view: a save that fails after that is the page's to tell
 * @param {((id: string, take: 'trust' | 'doubt' | null) => void) | null} [p.onTake]
 * @param {object} [p.clock]                           a test's own clock (notebookHooks.js)
 */
export default function NotebookView(props) {
  // Another stock is another notebook: nothing of the last one stays chosen or open.
  return <Notebook key={props.notebook.symbol} {...props} />;
}

function Notebook({ notebook: given, reducedMotion: told = null, figures = null, onDig = null, onChart = null, onAddNote = null, onTake = null, clock }) {
  const notebook = useMemo(() => readable(given), [given]);
  const asked = useLessMotion();
  const reducedMotion = told ?? asked;
  const [ref, room] = useBox({ w: 390, h: 735 });
  const spread = room.w >= SPREAD;
  const tall = room.h >= TALL;

  const [shelf, setShelf] = useState(() => openingShelf(notebook));
  const [chosen, setChosen] = useState({});               // a place on each shelf
  const [awaited, setAwaited] = useState(null);           // a note of their own that was saved and is not in the notebook yet: it shows as it comes
  const [open, setOpen] = useState(null);                 // the note that lies open over the phone's notebook
  const [part, setPart] = useState(null);                 // the part of a note that is open: { of: its place, title }
  const [writing, setWriting] = useState(false);
  const [failed, setFailed] = useState(false);            // a note of their own could not be saved, and waits

  const prices = useMemo(() => shownPrices(notebook), [notebook]);
  const fill = useMemo(() => fillOf(notebook, prices.dates), [notebook, prices]);
  const go = (nextShelf, next) => { setShelf(nextShelf); setAwaited(null); setPart(null); if (next) setChosen((was) => ({ ...was, [nextShelf]: next })); };
  const pick = (id) => { const note = notebook.notes.find((one) => one.id === id); if (note) go(note.shelf, id); };
  const book = useRef(null);                              // the notebook: the left page, or the phone's whole form
  const right = useRef(null);                             // the page beside it
  const page = useRef(null);                              // the page that lies over it on the phone
  const { settle, still, came } = useSettle();
  // However the year ends, it brings today's notes under the finger, where others stood.
  const year = useYearPlay(fill, { reducedMotion, clock, onRest: (id) => { settle(); pick(id); }, reading: () => Boolean(right.current?.contains(document.activeElement)) });

  // Everything below is drawn from the notebook as it stands at this moment: today's, or as it stood on a day of the year while that is played.
  const now = year.t === null ? null : fillAt(fill, year.t);
  const playing = now !== null;
  const stood = now?.stood ?? null;
  const shown = useMemo(() => (stood ? notebookOn(notebook, stood) : notebook), [notebook, stood]);
  const onShelf = playing ? shown.notes.find((note) => note.id === now.id).shelf : shelf;
  const places = placesOn(shown.notes, onShelf, shown.unknown);
  const place = playing ? now.id : [awaited, chosen[onShelf]].find((one) => places.includes(one)) ?? places[0] ?? null;
  const note = shown.notes.find((one) => one.id === place) ?? null;
  const ask = shown.unknown?.[onShelf] ?? null;
  const act = { dig: onDig, chart: onChart }[ask?.act] ?? null;
  const name = titleName(notebook);
  // On the phone an opened note lies over the notebook, which rests under it.
  const laid = open !== null && open === place && !spread;

  // What shows is what stays: a note that comes in, or one that moves, takes nobody anywhere else, and one that is gone does not open again by
  // itself. An open question gives way to the first note. A choice made since this was drawn is newer than what it shows, so that one stands.
  useEffect(() => {
    if (playing) return;
    if (open !== null && open !== place) setOpen(null);
    if (awaited !== null && awaited === place) setAwaited(null);
    if (note && chosen[onShelf] !== place) setChosen((was) => (was[onShelf] === chosen[onShelf] ? { ...was, [onShelf]: place } : was));
  }, [playing, open, awaited, place, note, chosen, onShelf]);

  const { from, hold, comes, keep } = useKeptFocus(writing || laid, (read) => page.current ?? (read ? right.current : null) ?? book.current);
  // Whoever presses anything has gone on, and the note they saved waits on its shelf without taking them there.
  const goOn = () => setAwaited(null);

  const choose = (nextShelf, next) => { year.stop(); go(nextShelf, next); };
  const onPin = (id) => { year.stop(); pick(id); };
  // Along today's shelf, also from a day of the year: it is today's notes that come.
  const onStep = (by) => { const all = placesOn(notebook.notes, onShelf, notebook.unknown); choose(onShelf, all[(all.indexOf(place) + by + all.length) % all.length]); };
  const onOpen = (event) => { settle(); from(event); year.stop(); setPart(null); setOpen(place); };
  const onShut = () => { settle(); hold(); setWriting(false); setOpen(null); };
  // A note that was opened before the room got wide lies under these no more: it would come back over them in a narrow one.
  const onAdd = (event) => { settle(); from(event); year.stop(); setOpen(null); setWriting(true); };
  // A press that was for "Stop" begins no other year when this one has ended under it. And it need not bring the focus along: with the focus on a
  // note's page the year would end before the next one.
  const onFill = (event) => { if (came()) return; if (!playing) settle(); arrive(event.currentTarget); setOpen(null); setPart(null); year.press(); };
  // The note stands on its shelf once the notebook it was saved in is handed back.
  const onKept = (id) => { setWriting(false); go('plays'); setAwaited(id); };
  const onKeyDown = (event) => {
    if (event.key !== 'Escape' || !(writing || laid)) return;
    event.stopPropagation();
    onShut();
  };

  const canAdd = onAddNote && notebook.notes.length > 0 && !playing;
  const day = playing ? dayText(now.day, notebook.today) : null;
  const head = { names: [name, notebook.symbol], lines: playing ? [COPY.countsBy(shown.notes.length, day)] : subtitlesOf(notebook) };
  const key = { line: keyOf(notebook, prices.dates), day };
  const narrow = room.w < BARE;
  // What is being read is not judged while the year goes on under it.
  const pages = { notebook: shown, figures, onTake: playing ? null : onTake, short: !tall, chosen: part?.of === place ? part.title : null, onChoose: (title) => setPart({ of: place, title }) };
  const picture = prices.dates.length === 0 ? null : (
    <YearPicture notebook={notebook} prices={prices} found={shown.notes} day={playing ? now.day : notebook.today} end={playing ? now.at : prices.dates.length - 1} chosen={place} onPick={onPin} big={spread} playing={playing} reducedMotion={reducedMotion} />
  );
  const fillButton = fill ? <FillButton playing={playing} reducedMotion={reducedMotion} last={year.last} onPress={onFill} bare={spread ? room.w < ROOMY : !tall} /> : null;
  const add = canAdd ? <AddButton onPress={onAdd} failed={failed} bare={narrow && !tall} /> : null;
  // Said aloud: the note that shows, each time it is another one. While the year runs by itself it is quiet; note by note, it has its day.
  const aloud = !note ? ask?.question : !playing ? note.line : reducedMotion ? COPY.told(day, note.line) : null;

  return (
    <div
      ref={ref}
      data-notebook={spread ? 'spread' : 'single'}
      onKeyDown={onKeyDown}
      onKeyDownCapture={goOn}
      onMouseDownCapture={still}
      onClickCapture={(event) => { if (!still(event)) goOn(); }}
      {...keep}
      style={{ position: 'relative', flex: 1, width: '100%', height: '100%', minWidth: 0, minHeight: 0, overflow: 'hidden', color: NB.ink, ...PAPER }}
    >
      <p aria-live="polite" data-notebook-aloud="" style={unseen}>{aloud}</p>
      <p aria-live="polite" data-notebook-unsaved="" style={unseen}>{canAdd && failed && !writing ? COPY.addFailedLabel : null}</p>
      <div inert={writing || laid} style={{ height: '100%' }}>
        {spread ? (
          <div style={{ height: '100%', display: 'grid', gridTemplateColumns: 'minmax(0, 1.62fr) minmax(384px, 1fr)' }}>
            <section ref={book} aria-label={COPY.title(name)} tabIndex={-1} style={{ minWidth: 0, minHeight: 0, boxSizing: 'border-box', padding: room.w >= COLUMNS ? '14px 28px 18px' : '14px 22px 16px', display: 'flex', flexDirection: 'column', ...scrolls }}>
              <Head {...head} big>{fillButton}{add}</Head>
              <div style={{ flex: 'none', height: pictureTall(room), margin: '4px 0 6px' }}>{picture}</div>
              <Key {...key} />
              <div style={{ flex: 'none', height: 10 }} />
              {room.w >= COLUMNS ? (
                <ShelfColumns notes={shown.notes} plans={shown.plans} unknown={shown.unknown} agents={notebook.agents} shelf={onShelf} chosen={place} onPick={choose} />
              ) : (
                <>
                  <ShelfTabs notes={shown.notes} unknown={shown.unknown} chosen={onShelf} onChoose={(next) => choose(next, null)} tall={false} />
                  <div role="tabpanel" aria-label={COPY.shelf[onShelf]} style={{ flex: '0 1 auto', minHeight: 160, display: 'flex', flexDirection: 'column', padding: '4px 8px 8px', border: `1px solid ${NB.line}`, borderRadius: '0 0 14px 14px', background: NB.card }}>
                    <NoteRows key={onShelf} notes={shown.notes} plans={shown.plans} ask={ask} shelf={onShelf} chosen={place} onPick={(next) => choose(onShelf, next)} />
                  </div>
                </>
              )}
            </section>
            <section key={place} ref={right} tabIndex={-1} aria-label={note ? note.short : COPY.unknown} data-notebook-right="" onClickCapture={year.stop} onKeyDownCapture={year.stop} style={{ minWidth: 0, minHeight: 0, boxSizing: 'border-box', padding: room.w >= COLUMNS ? '20px 26px 18px 28px' : '18px 20px 16px 22px', borderLeft: `1px solid ${NB.line}`, background: `linear-gradient(90deg, ${tint(NB.bg, 75)} 0, transparent 26px), ${NB.page}`, display: 'flex', flexDirection: 'column', ...scrolls }}>
              {note ? <NotePage note={note} {...pages} /> : ask ? <Unknown ask={ask} shelf={onShelf} act={act} figures={figures} big /> : null}
            </section>
          </div>
        ) : (
          <div ref={book} tabIndex={-1} data-shell-scroll="notebook" style={{ height: '100%', ...scrolls }}>
            <div style={{ height: `max(100%, ${LEAST}px)`, boxSizing: 'border-box', padding: `${tall ? 12 : 8}px ${narrow ? 14 : 16}px ${tall ? 16 : 12}px`, display: 'flex', flexDirection: 'column' }}>
              <Head {...head}>{tall ? null : fillButton}{add}</Head>
              <div style={{ flex: tall ? '1 1 176px' : '1 1 126px', minHeight: 112, maxHeight: 236, marginTop: tall ? 6 : 2 }}>{picture}</div>
              <div style={{ flex: 'none', height: tall ? 4 : 2 }} />
              <Key {...key} tall={tall}>{tall ? fillButton : null}</Key>
              <div style={{ flex: 'none', height: tall ? 10 : 8 }} />
              <ShelfTabs notes={shown.notes} unknown={shown.unknown} chosen={onShelf} onChoose={(next) => choose(next, null)} tall={tall} />
              <div style={{ flex: tall ? '1.6 1 367px' : '2 1 290px', minHeight: 276, display: 'flex' }}>
                <NoteCard note={note} notebook={shown} shelf={onShelf} places={places} at={places.indexOf(place)} onStep={onStep} onOpen={onOpen} act={act} figures={figures} tall={tall} reducedMotion={reducedMotion} steady={playing} />
              </div>
            </div>
          </div>
        )}
      </div>
      {laid ? (
        <motion.div
          key={note.id}
          ref={page}
          role="dialog"
          aria-label={note.short}
          tabIndex={-1}
          data-notebook-page=""
          initial={reducedMotion ? false : { y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={motionToken('smooth', { reducedMotion })}
          style={{ position: 'absolute', inset: 0, zIndex: 6, ...PAPER, ...scrolls }}
        >
          <div style={{ minHeight: '100%', boxSizing: 'border-box', padding: '4px 16px 16px', display: 'flex', flexDirection: 'column' }}>
            <Press ref={comes} onClick={onShut} data-notebook-back="" style={{ alignSelf: 'flex-start', height: 44, marginLeft: -2, padding: '0 12px 0 2px', display: 'flex', alignItems: 'center', gap: 9, color: NB.soft }}>
              <Icon name="back" /><span style={{ fontSize: 14, lineHeight: '18px', fontWeight: 700 }}>{COPY.back(name)}</span>
            </Press>
            <div style={{ flex: 'none', height: tall ? 6 : 0 }} />
            <NotePage note={note} {...pages} />
          </div>
        </motion.div>
      ) : null}
      <OwnNote open={writing} name={name} onSave={onAddNote} onSend={settle} onKept={onKept} onFailed={setFailed} onClose={onShut} big={spread} reducedMotion={reducedMotion} />
    </div>
  );
}
