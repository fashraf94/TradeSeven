// src/components/Research/Notebook/NotebookPictures.jsx
//
// The notebook's pictures. notebookGeometry.js says where everything goes; this file draws it, in the room each picture is given.
//   - The year: the price since shortly before the first look, every note pinned to the day it was found, and in violet the days we owned it.
//   - A note's proof, by its `kind`: visits, moves, years, share, pair, quote, plan. Each is told in words too, for a screen reader.
//   - `probe`: on an opened note each part of a picture is a button that says its own day and number. On a card a pointer does the same, and
//     the Tab key passes the picture by.

import React, { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import { motionToken } from '../../../theme/motion.js';
import { priceDecimals, priceText } from '../priceFormat.js';
import { NOTEBOOK_COPY as COPY, signOf, signed } from './notebookCopy.js';
import { useBox } from './notebookHooks.js';
import { dayText, playPoints } from './notebookModel.js';
import { MOST_VISITS, linesTo, moveColumns, playPicture, visitStrip, yearColumns, yearPicture } from './notebookGeometry.js';
import { MONO, NB, SHELF_LOOK, tint } from './notebookTheme.js';
import { Shape } from './NotebookMarks.jsx';

/** The room a picture is drawn in. What is drawn stands over it, so it never pushes the room larger. */
function Room({ w, h, style = null, children, ...rest }) {
  const [ref, box] = useBox({ w, h });
  return <div ref={ref} {...rest} style={{ position: 'relative', width: '100%', height: '100%', minHeight: 0, ...style }}>{children(box)}</div>;
}

/** The lines of a picture, as large as its room. The size is said here because src/index.css gives every <svg> `height: auto`. */
const Lines = ({ children }) => <svg aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', maxWidth: 'none', height: '100%', overflow: 'visible', pointerEvents: 'none' }}>{children}</svg>;
const Line = ({ d, ink, width, faint = 1 }) => (d ? <path d={d} fill="none" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: ink, strokeOpacity: faint }} /> : null);
const Dot = ({ x, y, ink, size = 9, ring = NB.bg, glow = false }) => (
  <span aria-hidden="true" style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: '50%', background: ink, boxShadow: glow ? `0 0 12px ${tint(ink, 70)}` : `0 0 0 2px ${ring}` }} />
);
const small = { position: 'absolute', fontSize: 11, lineHeight: '14px', color: NB.faint, whiteSpace: 'nowrap' };
const number = { position: 'absolute', fontFamily: MONO, fontSize: 11.5, lineHeight: '15px', fontWeight: 700, letterSpacing: '-0.02em', whiteSpace: 'nowrap' };
/** A word that a line may pass behind stays readable. */
const halo = (ground) => ({ textShadow: `0 0 3px ${ground}, 0 0 3px ${ground}, 0 0 5px ${ground}` });
const Months = ({ months }) => months.map((month) => <span key={month.x} aria-hidden="true" style={{ ...small, bottom: 0, left: month.x }}>{month.text}</span>);
const Years = ({ years }) => years.map((year) => (
  <span key={year.left} aria-hidden="true" style={{ ...small, boxSizing: 'border-box', bottom: 0, left: year.left, width: year.wide, borderTop: `1px solid ${tint(NB.ink, 20)}`, paddingTop: 2, fontFamily: MONO, fontSize: 10, textAlign: 'center' }}>{year.text}</span>
));

/* ---- the year ---- */

/**
 * @param {object} p.notebook     today's: every place in the picture hangs on it, so nothing moves while the year is played
 * @param {object} p.prices       the closes it shows (notebookModel.js shownPrices)
 * @param {object[]} p.found      the notes that are there at this moment, as they read
 * @param {string} p.day          the day it is in the picture, and
 * @param {number} p.end          how far its line has come, a place in `prices.dates`
 * @param {string|null} p.chosen  the note whose pin is lit
 */
export const YearPicture = memo(function YearPicture({ notebook, prices, found, big = false, ...rest }) {
  return (
    <Room w={big ? 708 : 358} h={big ? 248 : 176} role="group" aria-label={COPY.picture(notebook.name, dayText(prices.dates[0], notebook.today), found.length)} data-notebook-year="">
      {({ w, h }) => <Year {...{ notebook, prices, found, big, w, h, ...rest }} />}
    </Room>
  );
});

function Year({ notebook: { since, today, plans, notes }, prices: { dates, closes }, found, day, end, chosen, onPick, big, playing = false, reducedMotion = false, w, h }) {
  const picture = useMemo(() => yearPicture({ dates, closes, since, plans, notes, w, h, big, cap: COPY.capFirst }), [dates, closes, since, plans, notes, w, h, big]);
  const lines = linesTo(picture, end, day);
  const noteOf = (id) => found.find((note) => note.id === id);
  const size = picture.r * 2;
  const pins = picture.pins.filter((pin) => noteOf(pin.id));
  // On crowded days the pins' buttons lie over each other: a press goes to the pin it is nearest to. One without a place is the keyboard's.
  const press = (event, id) => {
    if (!event.detail) { onPick(id); return; }
    const { left, top } = event.currentTarget.parentElement.getBoundingClientRect();
    const far = (pin) => Math.hypot(pin.x - (event.clientX - left), pin.head - (event.clientY - top));
    onPick(pins.reduce((best, pin) => (far(pin) < far(best) ? pin : best)).id);
  };
  return (
    <>
      <Lines>
        <Line d={lines.before} ink={NB.faint} width={1.7} faint={0.6} />
        <Line d={lines.since} ink={NB.ink} width={2} faint={0.86} />
        <Line d={lines.inside} ink={NB.violet} width={4} />
      </Lines>
      <Months months={picture.months} />
      {picture.results.filter((result) => result.to <= day).map(({ id, from, pct, left, top }) => (
        <span key={id} role="img" aria-label={COPY.planCame(dayText(from, today), signed(pct))} data-notebook-came={id} style={{ ...number, ...halo(NB.bg), fontSize: 12.5, left, top, color: signOf(pct) < 0 ? NB.downWords : inkOf(pct) }}>{signed(pct)}</span>
      ))}
      {picture.cap ? (
        <>
          <Dot x={picture.cap.x} y={picture.cap.y} ink={NB.ink} size={7} />
          <span style={{ ...halo(NB.bg), position: 'absolute', left: picture.cap.left, top: picture.cap.top, fontSize: 12, lineHeight: '15px', fontWeight: 700, color: NB.ink, whiteSpace: 'nowrap' }}>{picture.cap.text}</span>
        </>
      ) : null}
      {/* On a day we owned it this dot has the color of that line, which is no longer than the dot at first. */}
      <Dot x={lines.at[0]} y={lines.at[1]} ink={lines.owned ? NB.violet : NB.ink} glow />
      {pins.map((pin) => {
        const note = noteOf(pin.id);
        const { ink, shape } = SHELF_LOOK[note.shelf];
        const stopped = note.state === 'stopped';
        const lit = pin.id === chosen;
        const says = COPY.told(dayText(note.day, today), note.short);
        return (
          <React.Fragment key={pin.id}>
            <span aria-hidden="true" style={{ position: 'absolute', left: pin.x - 0.5, top: pin.stem[0], width: 1, height: Math.max(0, pin.stem[1] - pin.stem[0]), background: stopped ? NB.stopped : ink, opacity: 0.55 }} />
            <motion.button
              type="button"
              data-notebook-pin={pin.id}
              aria-pressed={lit}
              aria-label={says}
              title={says}
              onClick={(event) => press(event, pin.id)}
              initial={playing && !reducedMotion ? { scale: 0.2 } : false}
              animate={{ scale: 1 }}
              transition={motionToken('bouncy', { reducedMotion })}
              style={{
                position: 'absolute', zIndex: lit ? 4 : 2, left: pin.x - 14, top: pin.head - 12, width: 28, height: 24, margin: 0, padding: 0, border: 0, background: 'transparent', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Shape shape={shape} size={size} ink={stopped ? NB.stopped : ink} hollow={stopped} style={{ background: stopped ? NB.bg : ink, borderWidth: stopped ? 2 : 0, boxShadow: lit ? `0 0 0 3px ${NB.ink}` : `0 0 0 2px ${NB.bg}` }} />
            </motion.button>
          </React.Fragment>
        );
      })}
    </>
  );
}

/* ---- the proofs ---- */

/** One part of a picture that says its own day and number when it is pressed or pointed at: a button on an opened note, plain on a card. */
function Part({ probe, says, onSay, style, children = null }) {
  const Tag = probe ? 'button' : 'span';
  const say = () => onSay(says);
  return (
    <Tag {...(probe ? { type: 'button', 'aria-label': says.join(': ') } : {})} data-notebook-part="" onClick={say} onPointerEnter={say} style={{ position: 'absolute', top: 0, height: '100%', margin: 0, padding: 0, border: 0, background: 'transparent', cursor: 'pointer', ...style }}>
      {children}
    </Tag>
  );
}

const Swatch = ({ ink, dotted = false }) => <span aria-hidden="true" style={{ flex: 'none', width: 14, height: 0, borderTop: `2px ${dotted ? 'dashed' : 'solid'} ${ink}` }} />;
const Legend = ({ children }) => <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: 0, display: 'flex', alignItems: 'center', gap: 11, fontSize: 12, lineHeight: '15px', color: NB.soft, whiteSpace: 'nowrap' }}>{children}</div>;
const Named = ({ mark, children, push = false }) => <span style={{ display: 'flex', alignItems: 'center', gap: 6, marginRight: push ? 'auto' : 0, minWidth: 0 }}>{mark}{children}</span>;
const INK = Object.freeze({ held: NB.up, fell: NB.down, neither: NB.flat });

const RESULTS = Object.freeze(['held', 'fell', 'neither']);
const visitSays = (visit, today) => [dayText(visit.day, today), COPY.visit(COPY[visit.result], visit.pct)];
const moveSays = (move, today) => [dayText(move.day, today), signed(move.pct)];
const yearSays = (year) => [String(year.year), COPY.outOf(year.value, 100)];

function Visits({ proof, notebook, probe, onSay, ring, w, h }) {
  const strip = visitStrip(proof.visits, w, h);
  return (
    <>
      <span aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: strip.line - 1, height: 2, background: NB.average, opacity: 0.8 }} />
      <Legend>
        <Named push mark={<Swatch ink={NB.average} />}>{proof.line}</Named>
        {RESULTS.map((key) => <Named key={key} mark={<Shape shape="dot" size={7} ink={INK[key]} />}>{COPY[key]}</Named>)}
      </Legend>
      {strip.cut ? <span aria-hidden="true" style={{ ...small, left: 0, top: 18 }}>{COPY.lastVisits(strip.cells.length, proof.visits.length)}</span> : null}
      {strip.cells.map(({ visit, left, wide, before, after, end }) => (
        <Part key={visit.day} probe={probe} says={visitSays(visit, notebook.today)} onSay={onSay} style={{ left, width: wide }}>
          <Lines><Line d={before} ink={NB.faint} width={1.6} /><Line d={after} ink={INK[visit.result]} width={2.4} /></Lines>
          <Dot x={end[0]} y={end[1]} ink={INK[visit.result]} size={8} ring={ring} />
        </Part>
      ))}
      <Years years={strip.years} />
    </>
  );
}

const inkOf = (pct) => ({ 1: NB.up, [-1]: NB.down, 0: NB.flat })[signOf(pct)];

/** A bar inside its part, with its number over or under it and its name at the foot. */
const Bar = ({ bar, ink, up = true }) => <span aria-hidden="true" style={{ position: 'absolute', left: bar.left, width: bar.wide, top: bar.top, height: bar.tall, background: ink, borderRadius: up ? '4px 4px 0 0' : '0 0 4px 4px' }} />;
const across = { left: '50%', transform: 'translateX(-50%)' };

function Moves({ proof, notebook, probe, onSay, w, h }) {
  const picture = moveColumns(proof.moves, w, h);
  return (
    <>
      <span aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: picture.line, height: 1, background: tint(NB.ink, 34) }} />
      {picture.columns.map(({ move, up, left, wide, bar, number: at, month }) => (
        <Part key={move.day} probe={probe} says={moveSays(move, notebook.today)} onSay={onSay} style={{ left, width: wide }}>
          <Bar bar={bar} ink={inkOf(move.pct)} up={up} />
          {at === null ? null : <span aria-hidden="true" style={{ ...number, ...at, color: NB.ink }}>{signed(move.pct)}</span>}
          <span aria-hidden="true" style={{ ...small, ...across, bottom: 17, color: NB.soft }}>{month}</span>
        </Part>
      ))}
      <Years years={picture.years} />
    </>
  );
}

function YearColumns({ proof, now, probe, onSay, w, h }) {
  const picture = yearColumns(proof.years, proof.even.value, w, h);
  return (
    <>
      {picture.columns.map((column) => (
        <Part key={column.year} probe={probe} says={yearSays(column)} onSay={onSay} style={{ left: column.left, width: column.wide }}>
          <Bar bar={column.bar} ink={column.last ? now : tint(NB.ink2, 62)} />
          {column.number === null ? null : <span aria-hidden="true" style={{ ...number, ...across, top: column.number, fontSize: 12, color: column.last ? NB.ink : NB.soft }}>{column.value}</span>}
          <span aria-hidden="true" style={{ ...small, ...across, top: picture.bottom + 4, fontFamily: MONO, fontSize: 10.5 }}>{column.name}</span>
        </Part>
      ))}
      <span aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: picture.even, height: 0, borderTop: `1.5px dashed ${NB.soft}`, pointerEvents: 'none' }} />
      <Legend>
        <Named push>{proof.caption}</Named>
        <Named mark={<Swatch ink={NB.soft} dotted />}>{proof.even.label}</Named>
      </Legend>
    </>
  );
}

/** What a point of a plan's picture says beside its day. Its prices have the decimals of the last one there is, as all of a stock's have (priceFormat.js). */
function pointSays({ kind, price, followed }, { prices: { closes } }) {
  if (kind === 'report') return COPY.report;
  const money = `$${priceText(price, priceDecimals(closes.at(-1)))}`;
  return kind === 'later' ? money : COPY[followed ? { bought: 'started', sold: 'ended' }[kind] : kind](money);
}

function Plan({ proof, notebook, ring, w, h }) {
  // Without its year: the months under it say where it is, and the note says when.
  const say = (point) => (point.kind === 'later' ? COPY.later(pointSays(point, notebook), dayText(point.day)) : pointSays(point, notebook));
  const picture = playPicture({ prices: notebook.prices, points: playPoints(proof, notebook), since: proof.since, w, h, say, reportWord: COPY.report });
  return (
    <>
      {picture.report ? (
        <>
          <span aria-hidden="true" style={{ position: 'absolute', left: picture.report.x - 0.75, top: 16, bottom: 18, width: 0, borderLeft: `1.5px dashed ${NB.gold}` }} />
          <span aria-hidden="true" style={{ position: 'absolute', left: picture.report.left, top: 0, fontSize: 11.5, lineHeight: '14px', fontWeight: 700, color: NB.gold, whiteSpace: 'nowrap' }}>{COPY.report}</span>
        </>
      ) : null}
      <Lines>
        <Line d={picture.before} ink={NB.faint} width={1.8} />
        <Line d={picture.after} ink={NB.soft} width={1.8} />
        <Line d={picture.inside} ink={NB.violet} width={3.4} />
      </Lines>
      {picture.dots.map((dot, i) => <Dot key={i} x={dot.x} y={dot.y} ink={dot.own ? NB.violet : NB.ink} ring={ring} />)}
      {picture.words.map((word, i) => <span key={i} aria-hidden="true" style={{ ...number, ...halo(ring), left: word.left, top: word.top, color: NB.ink }}>{word.text}</span>)}
      <Months months={picture.months} />
    </>
  );
}

/** Of every $100, how much each part is. A name stands under its part; where one has no room there, they all stand in a row with their numbers. */
function Share({ proof }) {
  const [ref, { w }] = useBox({ w: 326, h: 130 });
  const whole = proof.parts.reduce((sum, part) => sum + part.pct, 0);
  const room = w - 2 * (proof.parts.length - 1);
  const parts = proof.parts.map((part) => ({ ...part, wide: (room * part.pct) / whole, ground: part.own ? NB.teal : tint(NB.ink2, 34) }));
  const numbered = ({ pct, wide }) => wide >= 12 + `$${pct}`.length * 11.4;
  const under = parts.every((part) => numbered(part) && part.wide >= part.name.length * 6.8 + 2);
  // A part is as wide as its share. Its number stands over it, so that it takes no room of its own.
  const column = (part) => ({ flex: 'none', position: 'relative', width: part.wide, overflow: 'hidden' });
  return (
    <div ref={ref} role="img" aria-label={`${proof.parts.map((part) => `${part.name} $${part.pct}`).join(', ')}. ${proof.caption}`} style={{ width: '100%' }}>
      <div style={{ display: 'flex', gap: 2, height: 52 }}>
        {parts.map((part) => (
          <div key={part.name} data-notebook-share={part.name} style={{ ...column(part), borderRadius: Math.min(5, part.wide / 2), background: part.ground, color: part.own ? NB.bg : NB.ink }}>
            {numbered(part) ? <span style={{ position: 'absolute', left: 10, top: 14, fontSize: 20, lineHeight: '24px', fontWeight: 800, letterSpacing: '-0.02em' }}>{`$${part.pct}`}</span> : null}
          </div>
        ))}
      </div>
      {under ? (
        <div style={{ display: 'flex', gap: 2, marginTop: 8 }}>
          {parts.map((part) => <div key={part.name} style={{ ...column(part), boxSizing: 'border-box', paddingLeft: 2, fontSize: 12.5, lineHeight: '17px', color: NB.soft, whiteSpace: 'nowrap' }}>{part.name}</div>)}
        </div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 14, marginTop: 8, fontSize: 12.5, lineHeight: '17px', color: NB.soft }}>
          {parts.map((part) => <Named key={part.name} mark={<span aria-hidden="true" style={{ flex: 'none', width: 9, height: 9, borderRadius: 2.5, background: part.ground }} />}>{`${part.name} $${part.pct}`}</Named>)}
        </div>
      )}
      <div style={{ marginTop: 14, fontSize: 13, lineHeight: '18px', color: NB.faint }}>{proof.caption}</div>
    </div>
  );
}

/** One number before, and the same one now. Its bars get thinner before its words are cut. Nothing, or a loss, has no bar: its number says it. */
function Pair({ proof }) {
  const most = Math.max(...proof.rows.map((row) => row.value));
  const long = (row) => (row.value > 0 ? (100 * row.value) / most : 0);
  return (
    <div style={{ width: '100%', maxHeight: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
      {proof.rows.map((row) => (
        <div key={row.name} style={{ flex: '0 1 46px', minHeight: 30, display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: 'none', display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13, lineHeight: '17px', color: NB.soft }}><span>{row.name}</span><span style={{ fontFamily: MONO, fontWeight: 700, color: NB.ink }}>{row.text}</span></div>
          <div aria-hidden="true" data-notebook-pair="" style={{ flex: 1, minHeight: 6, marginTop: 7, width: `${long(row)}%`, borderRadius: '0 5px 5px 0', background: row.own ? NB.teal : tint(NB.ink2, 62) }} />
        </div>
      ))}
    </div>
  );
}

const clamped = (rows) => ({ display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: rows, overflow: 'hidden' });

function Quote({ proof, probe, rows }) {
  return (
    <blockquote style={{ margin: 0, width: '100%' }}>
      <p style={{ margin: 0, fontSize: 18.5, lineHeight: '26px', fontWeight: 500, fontStyle: 'italic', color: NB.ink, textWrap: 'pretty', ...(probe ? {} : clamped(rows)) }}>{proof.text}</p>
      {proof.by ? <footer style={{ marginTop: 8, fontSize: 12.5, lineHeight: '17px', color: NB.faint }}>{proof.by}</footer> : null}
    </blockquote>
  );
}

const DRAWN = Object.freeze({ visits: Visits, moves: Moves, years: YearColumns, plan: Plan });
const LAID = Object.freeze({ share: Share, pair: Pair, quote: Quote });

/** A drawn proof in words: what the picture is of, and then every part of it, each with its day. */
function wordsOf(proof, notebook) {
  const { today } = notebook;
  const title = proof.title ?? COPY.part[proof.kind];
  const [of, parts] = {
    visits: () => [[proof.line, proof.visits.length > MOST_VISITS && COPY.lastVisits(MOST_VISITS, proof.visits.length)], proof.visits.slice(-MOST_VISITS).map((visit) => visitSays(visit, today))],
    moves: () => [[title], proof.moves.map((move) => moveSays(move, today))],
    years: () => [[proof.caption], [...proof.years.map(yearSays), [proof.even.label, COPY.outOf(proof.even.value, 100)]]],
    plan: () => [[title], playPoints(proof, notebook).map((point) => [dayText(point.day, today), pointSays(point, notebook)])],
  }[proof.kind]();
  return [...of.filter(Boolean).map((text) => text.replace(/\.?$/, '.')), parts.map((says) => says.join(': ')).join('; ')].join(' ');
}

/**
 * The picture that proves a note. What is handed to it can be drawn (notebookModel.js readable), and nothing in `notebook` is later than the day
 * it shows, so neither is anything in the picture.
 * @param {object} p.proof
 * @param {object} p.notebook     for its prices, its plans and today
 * @param {boolean} [p.probe]     on an opened note: its parts are buttons, and a quote shows whole
 * @param {(says: [string, string] | null) => void} p.onSay   what the part under the finger says; null when it is left
 * @param {string} [p.now]        the color of the column that is now
 * @param {number} [p.rows]       the most lines of a quote on a card
 */
export const Proof = memo(function Proof({ proof, notebook, probe = false, onSay, ring = NB.bg, now = NB.gold, rows = 3 }) {
  const Picture = DRAWN[proof.kind];
  const Words = LAID[proof.kind];
  if (Words) return <Words proof={proof} probe={probe} rows={rows} />;
  const label = wordsOf(proof, notebook);
  return (
    <Room w={326} h={156} role={probe && proof.kind !== 'plan' ? 'group' : 'img'} aria-label={label} data-notebook-proof={proof.kind} onPointerLeave={() => onSay(null)}>
      {({ w, h }) => <Picture {...{ proof, notebook, probe, onSay, ring, now, w, h }} />}
    </Room>
  );
});
