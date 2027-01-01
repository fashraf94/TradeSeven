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

import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { motionToken } from '../../../theme/motion.js';
import { NOTEBOOK_COPY as COPY } from './notebookCopy.js';
import { dayText, fillAt, fillOf, keyOf, noteOn, openingShelf, placeOf, placesOn, readable, shownPrices, subtitlesOf, titleName } from './notebookModel.js';
import { NB, PAPER, tint } from './notebookTheme.js';
import { Icon } from './NotebookMarks.jsx';
import { arrive, useBox, useReturn, useYearPlay } from './notebookHooks.js';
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

const scrolls = { overflowY: 'auto', overflowX: 'hidden', WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' };

/**
 * @param {object} p.notebook                          notebookModel.js, A NOTEBOOK: the same object as long as nothing in it changes
 * @param {boolean} [p.reducedMotion]                  the page's own answer; without it, the browser's
 * @param {{ research?: (size: number) => React.ReactNode, archetype?: (size: number) => React.ReactNode }} [p.figures]   the app's own figures
 * @param {(() => void) | null} [p.onDig]              opens Dig Deeper on this stock; without it no button is drawn
 * @param {(() => void) | null} [p.onChart]            shows the Chart
 * @param {((words: string) => Promise<string>) | null} [p.onAddNote]   saves the player's own note and answers with its id
 * @param {((id: string, take: 'trust' | 'doubt' | null) => void) | null} [p.onTake]
 * @param {object} [p.clock]                           a test's own clock (notebookHooks.js)
 */
export default function NotebookView(props) {
  // Another stock is another notebook: nothing of the last one stays chosen or open.
  return <Notebook key={props.notebook.symbol} {...props} />;
}

function Notebook({ notebook: given, reducedMotion: told = null, figures = null, onDig = null, onChart = null, onAddNote = null, onTake = null, clock }) {
  const notebook = useMemo(() => readable(given), [given]);
  const asked = useReducedMotion();
  const reducedMotion = told ?? Boolean(asked);
  const [ref, room] = useBox({ w: 390, h: 735 });
  const spread = room.w >= SPREAD;
  const tall = room.h >= TALL;

  const [shelf, setShelf] = useState(() => openingShelf(notebook));
  const [chosen, setChosen] = useState({});
  const [open, setOpen] = useState(false);
  const [writing, setWriting] = useState(false);
  const leavesPage = useReturn(open);
  const leavesSheet = useReturn(writing);

  const prices = useMemo(() => shownPrices(notebook), [notebook]);
  const fill = useMemo(() => fillOf(notebook, prices.dates), [notebook, prices]);
  const pick = (id) => {
    const note = notebook.notes.find((one) => one.id === id);
    if (note) { setShelf(note.shelf); setChosen((was) => ({ ...was, [note.shelf]: id })); }
  };
  const year = useYearPlay(fill, { reducedMotion, clock, onRest: (t) => pick(fillAt(fill, t).id) });

  // Everything below is drawn from the notebook as it was at this moment: today's, or a day's of the year while it is played.
  const playing = year.t !== null;
  const now = playing ? fillAt(fill, year.t) : null;
  const until = playing ? Math.floor(now.at) : prices.dates.length - 1;
  const day = playing ? now.day ?? prices.dates[until] : notebook.today;
  const notes = useMemo(() => (playing ? fill.notes.map((note) => noteOn(note, day)) : notebook.notes), [notebook, fill, playing, day]);
  const found = useMemo(() => (playing ? notes.filter((note) => placeOf(prices.dates, note.day) <= until) : notes), [notes, playing, prices, until]);
  const onShelf = playing ? notes.find((note) => note.id === now.id).shelf : shelf;
  const places = placesOn(found, onShelf, notebook.unknown);
  const place = playing ? now.id : places.includes(chosen[onShelf]) ? chosen[onShelf] : places[0] ?? null;
  const note = found.find((one) => one.id === place) ?? null;
  const ask = notebook.unknown?.[onShelf] ?? null;
  const act = { dig: onDig, chart: onChart }[ask?.act] ?? null;
  const name = titleName(notebook);
  // On the phone an opened note lies over the notebook, which rests under it.
  const laid = open && !spread && note !== null;

  const choose = (nextShelf, next) => { year.stop(); setShelf(nextShelf); if (next) setChosen((was) => ({ ...was, [nextShelf]: next })); };
  const onPin = (id) => { year.stop(); pick(id); };
  const onStep = (by) => choose(onShelf, places[(places.indexOf(place) + by + places.length) % places.length]);
  const onOpen = (event) => { leavesPage(event); choose(onShelf, place); setOpen(true); };
  const onAdd = (event) => { leavesSheet(event); year.stop(); setWriting(true); };
  // The note stands on its shelf once the notebook it was saved in is handed back; choosing it here waits for that.
  const onSave = async (words) => { const id = await onAddNote(words); setShelf('plays'); setChosen((was) => ({ ...was, plays: id })); setWriting(false); };
  const onKeyDown = (event) => {
    if (event.key !== 'Escape' || !(writing || laid)) return;
    event.stopPropagation();
    if (writing) setWriting(false); else setOpen(false);
  };

  const canAdd = onAddNote && notebook.notes.length > 0 && !playing;
  const head = { names: [name, notebook.symbol], lines: playing ? [COPY.countsBy(found.length, dayText(day, notebook.today))] : subtitlesOf(notebook) };
  const key = { line: keyOf(notebook), day: playing ? dayText(day, notebook.today) : null };
  const narrow = room.w < BARE;
  const pages = { notebook, figures, onTake, short: !tall };
  const picture = prices.dates.length === 0 ? null : (
    <YearPicture name={notebook.name} since={notebook.since} prices={prices} plans={notebook.plans} notes={notes} end={playing ? now.at : prices.dates.length - 1} chosen={place} onPick={onPin} big={spread} playing={playing} reducedMotion={reducedMotion} />
  );
  const fillButton = fill ? <FillButton playing={playing} reducedMotion={reducedMotion} onPress={year.press} bare={spread ? room.w < ROOMY : !tall} /> : null;
  const add = canAdd ? <AddButton onPress={onAdd} bare={narrow && !tall} /> : null;

  return (
    <div
      ref={ref}
      tabIndex={-1}
      data-notebook={spread ? 'spread' : 'single'}
      onKeyDown={onKeyDown}
      style={{ position: 'relative', outline: 'none', flex: 1, width: '100%', height: '100%', minWidth: 0, minHeight: 0, overflow: 'hidden', color: NB.ink, ...PAPER }}
    >
      <div inert={writing || laid} style={{ height: '100%' }}>
        {spread ? (
          <div style={{ height: '100%', display: 'grid', gridTemplateColumns: 'minmax(0, 1.62fr) minmax(384px, 1fr)' }}>
            <section aria-label={COPY.title(name)} style={{ minWidth: 0, minHeight: 0, boxSizing: 'border-box', padding: room.w >= COLUMNS ? '14px 28px 18px' : '14px 22px 16px', display: 'flex', flexDirection: 'column', ...scrolls }}>
              <Head {...head} big>{fillButton}{add}</Head>
              <div style={{ flex: 'none', height: pictureTall(room), margin: '4px 0 6px' }}>{picture}</div>
              <Key {...key} />
              <div style={{ flex: 'none', height: 10 }} />
              {room.w >= COLUMNS ? (
                <ShelfColumns notes={found} plans={notebook.plans} unknown={notebook.unknown} agents={notebook.agents} shelf={onShelf} chosen={place} onPick={choose} />
              ) : (
                <>
                  <ShelfTabs notes={found} unknown={notebook.unknown} chosen={onShelf} onChoose={(next) => choose(next, null)} tall={false} />
                  <div role="tabpanel" aria-label={COPY.shelf[onShelf]} style={{ flex: '0 1 auto', minHeight: 160, display: 'flex', flexDirection: 'column', padding: '4px 8px 8px', border: `1px solid ${NB.line}`, borderRadius: '0 0 14px 14px', background: NB.card }}>
                    <NoteRows notes={found} plans={notebook.plans} ask={ask} shelf={onShelf} chosen={place} onPick={(next) => choose(onShelf, next)} />
                  </div>
                </>
              )}
            </section>
            <section aria-live={playing ? 'off' : 'polite'} style={{ minWidth: 0, minHeight: 0, boxSizing: 'border-box', padding: room.w >= COLUMNS ? '20px 26px 18px 28px' : '18px 20px 16px 22px', borderLeft: `1px solid ${NB.line}`, background: `linear-gradient(90deg, ${tint(NB.bg, 75)} 0, transparent 26px), ${NB.page}`, display: 'flex', flexDirection: 'column', ...scrolls }}>
              {note ? <NotePage key={note.id} note={note} {...pages} /> : ask ? <Unknown ask={ask} shelf={onShelf} act={act} figures={figures} big /> : null}
            </section>
          </div>
        ) : (
          <div data-shell-scroll="notebook" style={{ height: '100%', ...scrolls }}>
            <div style={{ height: `max(100%, ${LEAST}px)`, boxSizing: 'border-box', padding: `${tall ? 12 : 8}px ${narrow ? 14 : 16}px ${tall ? 16 : 12}px`, display: 'flex', flexDirection: 'column' }}>
              <Head {...head}>{tall ? null : fillButton}{add}</Head>
              <div style={{ flex: tall ? '1 1 176px' : '1 1 126px', minHeight: 112, maxHeight: 236, marginTop: tall ? 6 : 2 }}>{picture}</div>
              <div style={{ flex: 'none', height: tall ? 4 : 2 }} />
              <Key {...key} tall={tall}>{tall ? fillButton : null}</Key>
              <div style={{ flex: 'none', height: tall ? 10 : 8 }} />
              <ShelfTabs notes={found} unknown={notebook.unknown} chosen={onShelf} onChoose={(next) => choose(next, null)} tall={tall} />
              <div style={{ flex: tall ? '1.6 1 367px' : '2 1 290px', minHeight: 276, display: 'flex' }}>
                <NoteCard key={onShelf} note={note} notebook={notebook} shelf={onShelf} places={places} at={places.indexOf(place)} onStep={onStep} onOpen={onOpen} act={act} figures={figures} tall={tall} playing={playing} reducedMotion={reducedMotion} />
              </div>
            </div>
          </div>
        )}
      </div>
      {laid ? (
        <motion.div
          key={note.id}
          data-notebook-page=""
          initial={reducedMotion ? false : { y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={motionToken('smooth', { reducedMotion })}
          style={{ position: 'absolute', inset: 0, zIndex: 6, ...PAPER, ...scrolls }}
        >
          <div style={{ minHeight: '100%', boxSizing: 'border-box', padding: '4px 16px 16px', display: 'flex', flexDirection: 'column' }}>
            <Press ref={arrive} onClick={() => setOpen(false)} data-notebook-back="" style={{ alignSelf: 'flex-start', height: 44, marginLeft: -2, padding: '0 12px 0 2px', display: 'flex', alignItems: 'center', gap: 9, color: NB.soft }}>
              <Icon name="back" /><span style={{ fontSize: 14, lineHeight: '18px', fontWeight: 700 }}>{COPY.back(name)}</span>
            </Press>
            <div style={{ flex: 'none', height: tall ? 6 : 0 }} />
            <NotePage note={note} {...pages} />
          </div>
        </motion.div>
      ) : null}
      {writing ? <OwnNote name={name} onSave={onSave} onClose={() => setWriting(false)} big={spread} reducedMotion={reducedMotion} /> : null}
    </div>
  );
}
