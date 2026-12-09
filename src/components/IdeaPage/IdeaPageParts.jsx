// src/components/IdeaPage/IdeaPageParts.jsx
//
// THE IDEA'S PAGE, slice I2 — the page's parts, each drawing one part of the reader's page (ideaPageModel.js readIdeaView)
// in the design's look (docs/design/20261202_FILM_ROOM_SECTION_MOCKUP.html: R8Head, Marks9, Figures9, Thesis9, R9Pin,
// NameTile9, LastNight, R9Panel, RunFoot9).
//
// THE WORDS ARE THE VIEW'S (spec RP-2). Every word and figure drawn here is a string of the page, unchanged. Where two of
// them sit side by side, CSS spaces them: no part adds a joining word, a separator or a mark (IC-4). The only text a part
// supplies is the book's own (IC-6): the marks of its Quote; the ledger's "Entry" beside a bought-today name's price; and
// the book's two ways of signing a quote, which join the view's own words with theirs, as the book and the hub sign the
// same quotes (Amendment C, ID-23): a call's words are signed afterClose(desk's name, date), and the thesis thesisCapOf.
// Each is taken from the book's copy module, never typed here.
//
// THE HUB'S RULES (spec RP-1, RP-13). No effect, timer, listener, observer or read; no ref. Imports: React, the book's
// parts, style and copy (src/components/PracticeField/), and this folder's style.
//
// Plain words only in this file (spec RP-16): the app's style scanner reads it.

import React from 'react';
import { Quote, Chip, CallWord, LineGauge } from '../PracticeField/IdeaBookParts';
import { IB, HAIR, mono, signColor, BOOK_TEXT } from '../PracticeField/ideaBookStyle';
import { IDEA_BOOK_COPY, thesisCapOf } from '../PracticeField/ideaBookCopy';
import { LABEL, PANEL } from './ideaPageStyle';

/** The book's ledger head over a name's entry price ("Name · Entry · Now · Line"): drawn beside a bought-today entry (IC-6). */
export const ENTRY_HEAD = IDEA_BOOK_COPY.ledgerHeads[1];

// ── THE PINS' SHAPES ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * A pin's visible mark, one shape per kind (the design's R9Pin): a shake a hollow circle, a sale at its line a hollow
 * diamond, a delisting a filled square. `flat` draws it bare (the legend, the panel, a name tile); otherwise it is ringed
 * in the page's background, and in teal when selected. Never a number (RP-2). The ringed shape is marked, so a forced
 * palette can draw the selected ring as an outline (ideaPageStyle.js; Amendment C, ID-15).
 */
export function PinMark({ kind, size = 22, selected = false, flat = false }) {
  const ring = flat ? 'none' : selected ? `0 0 0 2.5px ${IB.bg}, 0 0 0 4.5px ${IB.teal}` : `0 0 0 2px ${IB.bg}`;
  const line = size < 14 ? 1.4 : 1.75;
  const box = { width: size, height: size, position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 };
  if (kind === 'shake') {
    return <span aria-hidden="true" data-ip-pin-mark={kind} data-ip-ring={flat ? undefined : ''} style={{ ...box, borderRadius: '50%', boxSizing: 'border-box', background: flat ? 'transparent' : IB.bg, border: `${line}px solid ${IB.ink}`, boxShadow: ring }} />;
  }
  const filled = kind === 'delisted';
  const side = Math.round(size * (filled ? 0.86 : 0.74));
  // The filled square has a border of its own colour too, so it still shows where a forced palette drops backgrounds.
  const shape = filled
    ? { borderRadius: size < 14 ? 2 : 4, background: IB.ink, border: `${line}px solid ${IB.ink}` }
    : { transform: 'rotate(45deg)', borderRadius: size < 14 ? 1 : 2, background: flat ? 'transparent' : IB.bg, border: `${line}px solid ${IB.ink}` };
  return (
    <span aria-hidden="true" data-ip-pin-mark={kind} style={box}>
      <span data-ip-ring={flat ? undefined : ''} style={{ position: 'absolute', width: side, height: side, boxSizing: 'border-box', boxShadow: ring, ...shape }} />
    </span>
  );
}

// ── THE HEAD AND THE SELLING LINE ───────────────────────────────────────────────────────────────────────────────────

/** The head (spec §4 item 1): the kind and the subject, then the desk's name. Not `desk`, the engine's key (IC-11). */
export function Head({ head }) {
  const kind = { ...mono(9.5, IB.ink2, 600), letterSpacing: '0.12em', textTransform: 'uppercase', border: `1px solid ${IB.hair2}`, padding: '3px 7px', borderRadius: 5, whiteSpace: 'nowrap', lineHeight: 1.3 };
  return (
    <div data-ip-part="head" style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px 9px', minWidth: 0 }}>
        <span style={kind}>{head.kind}</span>
        <h2 style={{ margin: 0, fontSize: 'var(--ip-subject)', fontWeight: 700, letterSpacing: '-0.015em', lineHeight: 1.15, color: IB.ink, minWidth: 0, overflowWrap: 'anywhere' }}>{head.subject}</h2>
      </div>
      <span style={{ fontSize: 12.5, lineHeight: 1.35, color: IB.ink2 }}>{head.deskName}</span>
    </div>
  );
}

/** The selling line, under the head (IC-4): the book's word and the rest, two spans spaced by CSS. */
export function SellingLine({ selling }) {
  return (
    <p data-ip-part="selling" style={{ margin: 0, display: 'flex', flexWrap: 'wrap', columnGap: 6, fontSize: 12.5, lineHeight: 1.4, color: IB.ink2 }}>
      <span style={{ color: IB.ink, fontWeight: 700 }}>{selling.word}</span>
      <span>{selling.rest}</span>
    </p>
  );
}

// ── THE TWO MARKS ───────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The second mark's shape (the design's HeldMark): not shaken a dashed ring, shaken a ring with a solid centre. Its size
 * is the page's measure for the width (16 px, 14 on a narrow page). Its ring and its centre are marked, so a forced
 * palette draws them in the system's text colour (ideaPageStyle.js; Amendment D, IE-8).
 */
function HeldMark({ form }) {
  const ring = form === 'shaken' ? IB.ink : IB.ink2;
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" data-ip-held-mark="" style={{ display: 'block', flexShrink: 0, width: 'var(--ip-held)', height: 'var(--ip-held)' }}>
      <circle data-ip-held-ring="" cx="8" cy="8" r="6" style={{ fill: 'none', stroke: ring, strokeWidth: 1.8, strokeDasharray: form === 'shaken' ? 'none' : '2.6 2.4' }} />
      {form === 'shaken' ? <circle data-ip-fill="ink" cx="8" cy="8" r="2.7" style={{ fill: IB.ink }} /> : null}
    </svg>
  );
}

/**
 * One figure of the first mark: its percent, and its dollars small beside it (spec Q-2), each in its own sign's colour
 * (RP-5). Where the cell is too narrow for both on one line, the dollars go under the percent.
 */
function FigureValue({ figure }) {
  const color = signColor(figure.dir);
  return (
    <span style={{ display: 'inline-flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 6, minWidth: 0 }}>
      <span data-ip-figure="" style={{ ...mono('var(--ip-fig)', color, 700), lineHeight: 1.35, whiteSpace: 'nowrap' }}>{figure.text}</span>
      <span data-ip-figure="" style={{ ...mono(10.5, color, 500), lineHeight: 1.35, whiteSpace: 'nowrap' }}>{figure.sub}</span>
    </span>
  );
}

/**
 * One figure under its label, so a reader meets each label just before its figure. The first label stays on one line,
 * as the design keeps "Gain or loss"; the second may wrap, as the design's "Against" does. Its two lines sit in the
 * cell's two rows (ideaPageStyle.js), so the two values stay level.
 */
function Figure({ figure, whole }) {
  return (
    <span data-ip-figure-box="" className="ip-figure">
      <span style={{ fontSize: 'var(--ip-fig-label)', lineHeight: 1.25, color: IB.ink2, whiteSpace: whole ? 'nowrap' : 'normal' }}>{figure.label}</span>
      <FigureValue figure={figure} />
    </span>
  );
}

/**
 * The two marks (spec §4 item 2). The first, "So far": its two figures, each under its own label; or, when the last
 * close isn't final, the view's reason in their place (RP-6). The two figures sit side by side, each as wide as it needs;
 * in a cell too narrow for both, the second goes under the first (ideaPageStyle.js). The second mark, how the idea is
 * held: drawn only when the reader sends it, so never while shakes are not measured (RP-9).
 */
export function Marks({ soFar, held }) {
  const cell = { ...PANEL, padding: 'var(--ip-cell-pad)', display: 'flex', flexDirection: 'column', gap: 5 };
  const word = { fontSize: 'var(--ip-mark-word)', fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.2, color: IB.ink };
  const columns = soFar && held ? 'minmax(0, 1fr) max-content' : 'minmax(0, 1fr)';
  return (
    <div data-ip-part="marks" style={{ display: 'grid', gridTemplateColumns: columns, gap: 'var(--ip-marks-gap)', minWidth: 0 }}>
      {soFar ? (
        <div data-ip-part="so-far" className="ip-so-far" style={cell}>
          <span style={word}>{soFar.label}</span>
          {soFar.waiting !== undefined ? (
            <span data-ip-waiting="" style={{ ...BOOK_TEXT, color: IB.ink2 }}>{soFar.waiting}</span>
          ) : (
            <span className="ip-figures">
              <Figure figure={soFar.gainOrLoss} whole />
              <Figure figure={soFar.against} whole={false} />
            </span>
          )}
        </div>
      ) : null}
      {held ? (
        <div data-ip-part="held" style={cell}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <HeldMark form={held.form} />
            <span style={{ ...word, whiteSpace: 'nowrap' }}>{held.text}</span>
          </span>
        </div>
      ) : null}
    </div>
  );
}

// ── THE THESIS ──────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The thesis, as written (spec §4 item 8; RP-11): its heading, its text quoted and signed as the book signs it, who wrote it
 * and when (thesisCapOf; none when the view names neither), then each later
 * part the view sends, in the spec's order, each under its own label. No mark beside any of them.
 */
export function Thesis({ thesis, parts }) {
  return (
    <section data-ip-part="thesis" style={{ boxSizing: 'border-box', minWidth: 0, borderRadius: 14, border: `1px dashed ${IB.hair2}`, padding: 'var(--ip-box-pad)', display: 'flex', flexDirection: 'column', gap: 'var(--ip-box-gap)' }}>
      {thesis ? (
        <>
          <h3 style={{ ...mono(10, IB.ink2, 600), margin: 0, letterSpacing: '0.14em', textTransform: 'uppercase', lineHeight: 1.4 }}>{thesis.label}</h3>
          <Quote size={13.5} cap={thesisCapOf(thesis)}>{thesis.text}</Quote>
        </>
      ) : null}
      {parts.map((p) => (
        <div key={p.key} data-ip-thesis-part={p.key} style={{ display: 'flex', flexDirection: 'column', gap: 4, borderTop: `1px dashed ${IB.hair2}`, paddingTop: 'var(--ip-box-gap)' }}>
          <span style={LABEL}>{p.label}</span>
          <Quote size={13.5}>{p.text}</Quote>
        </div>
      ))}
    </section>
  );
}

// ── THE NAMES ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** The states whose tile is a name that has left the idea: drawn dashed, as the design's sold tile. */
const LEFT = ['sold_line', 'delisted', 'sold'];
/** The pin shape a left name's tile carries, where its state names one kind. */
const LEFT_MARK = { sold_line: 'sold_at_line', delisted: 'delisted' };

/**
 * One name (spec §4 item 5; IC-11): its symbol, its gauge and its sentence — `text`, or the distance's words for a held
 * name — and a bought-today name's entry beside the book's own "Entry". A held name with no distance shows its symbol
 * alone (Amendment A IA-1). `wide` is the design's one-name tile: symbol, gauge and words on one row.
 */
function NameTile({ name, wide }) {
  const d = name.distance;
  const gauge = d ? <div style={{ display: 'flex', minWidth: 40 }}><LineGauge gauge={d.gauge} near={d.near} /></div> : null;
  const strong = (d && d.near) || name.state === 'line_hit';
  const left = LEFT.includes(name.state);
  const skin = {
    boxSizing: 'border-box', borderRadius: 12, minWidth: 0,
    background: left ? 'transparent' : strong ? IB.raised : IB.surface,
    border: left ? `1px dashed ${IB.hair2}` : `1px solid ${strong ? IB.hair2 : IB.hair}`,
  };
  const symbol = <span style={{ ...mono(12.5, IB.ink, 700), lineHeight: 1.3 }}>{name.symbol}</span>;
  const sentence = name.state === 'held' ? (d ? d.text : null) : name.text;
  // A near or hit name's words and a left name's are set strong, as the design sets its near and sold tiles' words.
  const loud = strong || left;
  const words = sentence ? (
    <span style={{ fontSize: 11, lineHeight: 1.3, color: loud ? IB.ink : IB.ink2, fontWeight: loud ? 600 : 400, overflowWrap: 'anywhere' }}>{sentence}</span>
  ) : null;
  const entry = name.state === 'bought_today' && name.entry !== null ? (
    <span style={{ display: 'inline-flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 6 }}>
      <span style={{ fontSize: 10.5, lineHeight: 1.3, color: IB.ink2 }}>{ENTRY_HEAD}</span>
      <span style={{ ...mono(11.5, IB.ink, 600), lineHeight: 1.3 }}>{name.entry}</span>
    </span>
  ) : null;
  if (wide && gauge) {
    return (
      <div data-ip-name={name.symbol} role="listitem" style={{ ...skin, padding: '9px 12px', display: 'grid', gridTemplateColumns: 'auto minmax(40px, 1fr) auto', columnGap: 10, alignItems: 'center' }}>
        {symbol}{gauge}<span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', textAlign: 'right', gap: 1, minWidth: 0 }}>{words}</span>
      </div>
    );
  }
  return (
    <div data-ip-name={name.symbol} role="listitem" style={{ ...skin, padding: '8px 8px 9px', display: 'flex', flexDirection: 'column', gap: 5 }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{symbol}{LEFT_MARK[name.state] ? <PinMark kind={LEFT_MARK[name.state]} size={11} flat /> : null}</span>
      {gauge}{words}{entry}
    </div>
  );
}

/** The name tiles, directly under the chart (spec §4 item 5): one column for one name; two on a narrow page past three. */
export function Names({ names }) {
  const many = names.length;
  const columns = { '--ip-names-many': many, '--ip-names-narrow': many > 3 ? 2 : many };
  return (
    <div data-ip-part="names" className="ip-names" role="list" style={columns}>
      {names.map((n, k) => <NameTile key={`${n.symbol}-${k}`} name={n} wide={many === 1} />)}
    </div>
  );
}

// ── THE NIGHTS ──────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * One night, in its form (spec §4 item 6). A call: the label, the book's word for the call, the desk's words quoted and
 * signed as the book signs them, afterClose(desk's name, date), and the line that says an exit was not carried out. A
 * failed check or a night with no call: the view's line, not quoted; under "Last night" (`last`) beside its label the
 * night's own date (Amendment C, ID-7), and in the pin panel alone. Under "Last night" the label is a heading (ID-16),
 * so the row that holds it is a block, as a heading's parent must be.
 */
export function NightEntry({ label, night, last = false }) {
  const Label = last ? 'h3' : 'span';
  const labelStyle = last ? { ...LABEL, margin: 0 } : LABEL;
  if (night.kind === 'call') {
    const c = night.call;
    return (
      <div data-ip-night={night.kind} style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <Label style={labelStyle}>{label}</Label>
          <CallWord kind={c.kind} />
        </div>
        <Quote size={15} cap={IDEA_BOOK_COPY.afterClose(c.deskName, c.date)}>{c.text}</Quote>
        {c.notCarriedOut !== null ? <span style={{ ...BOOK_TEXT }}>{c.notCarriedOut}</span> : null}
      </div>
    );
  }
  return (
    <div data-ip-night={night.kind} style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
      {last ? (
        <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
          <Label style={labelStyle}>{label}</Label>
          <span data-ip-night-date="" style={{ fontSize: 11.5, lineHeight: 1.3, color: IB.ink2, fontVariantNumeric: 'tabular-nums' }}>{night.label}</span>
        </div>
      ) : null}
      <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.45, color: IB.ink2, textWrap: 'pretty' }}>{night.text}</p>
    </div>
  );
}

/** "Last night" (spec §4 item 7): the newest night, under its label, in its form. */
export function LastNight({ label, night }) {
  return (
    <section data-ip-part="last-night" style={{ ...PANEL, padding: 'var(--ip-box-pad)', display: 'flex', flexDirection: 'column', gap: 'var(--ip-box-gap)' }}>
      <NightEntry label={label} night={night} last />
    </section>
  );
}

/**
 * The pin panel (spec §4 item 6; IC-9): the selected pin's mark, its fact and its tag, then that night; and the count of
 * more shakes, as the design's R9Panel holds it. It is a polite live region, read out whole, so a new selection is read
 * out as one (IC-8; Amendment C, ID-24). `id` is the page's, which the chart block's link names (Amendment D, IE-9).
 */
export function PinPanel({ id, pin, night, label, more }) {
  const indent = { marginLeft: 36, minWidth: 0 };
  return (
    <div id={id} data-ip-part="pin-panel" aria-live="polite" aria-atomic="true" style={{ ...PANEL, borderRadius: 16, border: `1px solid ${IB.hair2}`, padding: 'var(--ip-panel-pad)', display: 'flex', flexDirection: 'column', gap: 'var(--ip-panel-gap)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, minWidth: 0 }}>
        <span style={{ width: 26, flexShrink: 0, display: 'inline-flex', justifyContent: 'center' }}><PinMark kind={pin.kind} size={22} flat /></span>
        <span style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
          <span data-ip-fact="" style={{ fontSize: 13.5, lineHeight: 1.45, color: IB.ink2, overflowWrap: 'anywhere' }}>{pin.fact}</span>
          {pin.tag !== null ? <span style={{ display: 'flex' }}><Chip>{pin.tag}</Chip></span> : null}
        </span>
      </div>
      {night ? <div style={indent}><NightEntry label={label} night={night} /></div> : null}
      {more !== null ? <div data-ip-more="" style={{ ...indent, borderTop: HAIR, paddingTop: 'var(--ip-panel-gap)', fontSize: 12.5, lineHeight: 1.4, color: IB.ink2 }}>{more}</div> : null}
    </div>
  );
}

/** With no pins, the panel's place: the view's "nothing has shaken it" line when it sends one (IC-9). */
export function NoPins({ text }) {
  return <p data-ip-part="no-pins" style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: IB.ink }}>{text}</p>;
}

// ── THE FOOT ────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The foot (IC-5): the sessions as a bar cut into `of` pieces, those before `progress` filled, and the view's line beside
 * it, on the same row (the design drew it under the bar; IC-5 says beside). Where the row is too narrow for both, the line
 * wraps under the bar. The bar is a picture of the line, so it is hidden from assistive technology. The design also draws
 * the pins on the bar; the page leaves them out, as the build report says (§5): they are drawn on the chart. Each piece
 * is marked filled or empty, so a forced palette draws the two in two of the system's colours (Amendment D, IE-8).
 */
export function Foot({ foot }) {
  const pieces = [];
  for (let k = 0; k < foot.of; k += 1) {
    const filled = (k + 0.5) / foot.of < foot.progress;
    pieces.push(<span key={k} data-ip-piece={filled ? 'filled' : 'empty'} style={{ flex: 1, height: 6, borderRadius: 1, background: filled ? IB.ink2 : IB.hair2 }} />);
  }
  return (
    <section data-ip-part="foot" style={{ ...PANEL, borderRadius: 16, padding: '12px 14px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 12px' }}>
      <span aria-hidden="true" data-ip-bar="" style={{ display: 'flex', flex: '1 1 auto', minWidth: 96, gap: foot.of > 40 ? 1.5 : 2 }}>{pieces}</span>
      <span style={{ ...mono(11, IB.ink2), lineHeight: 1.35, flex: '0 1 auto' }}>{foot.text}</span>
    </section>
  );
}
