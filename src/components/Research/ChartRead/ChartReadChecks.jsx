// src/components/Research/ChartRead/ChartReadChecks.jsx
//
// The Chart view's read — THE RULES COLUMN ON A WIDE SCREEN (build prompt of 3 Dec 2026, ST-13; the 19 Nov build PG-1,
// PG-4; §6, CR-3, SH-1, SH-2). Beside the chart, never a layer: the read, then every group and rule as a list, in the
// checks' order. Each row shows its two numbers, its plain definition and its mark numbers; tapping a row lights its
// marks on the chart and scrolls nothing, tapping it again clears it (PG-4). Outside an uptrend the pattern groups are
// not read: one block says so (ST-3), never failed rows. On the Battle chart every row is plain text (FU-3, ST-11).
// On a phone the same rules are the strip's cards (ChartReadStrip.jsx). Every word is the model's (chartRead.js
// checksOf → chartReadCopy.js); this file holds none.

import React from 'react';
import { ST, MONO, tint } from '../Sheet/sheetTheme.js';
import { checksOf } from './chartRead.js';
import { CHART_READ_COPY as C } from './chartReadCopy.js';
import { ReadCard, MarkNumber } from './ChartReadCards.jsx';

const eyebrow = (color) => ({ fontFamily: MONO, fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 700, color, whiteSpace: 'nowrap' });
const mono = (size, color) => ({ fontFamily: MONO, fontSize: size, color, lineHeight: 1.45 });
const bare = { all: 'unset', boxSizing: 'border-box' };
const GLYPH = { pass: ['✓', ST.green], fail: ['✗', ST.ink2], unknown: ['–', ST.ink3], quiet: ['·', ST.ink3] };

const msOf = (v) => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') { const ms = Date.parse(v); return Number.isFinite(ms) ? ms : null; }
  if (v && typeof v.toMillis === 'function') { try { const ms = v.toMillis(); return Number.isFinite(ms) ? ms : null; } catch { return null; } }
  return null;
};
/** The sector rank's two fields from the technical score document, or null. */
export const sectorOf = (doc) => (doc && typeof doc === 'object' ? { percentile: doc.factors?.sectorRSPercentile ?? null, updatedAtMs: msOf(doc.updatedAt) } : null);

function Row({ row, litKey, onRow, first, battle }) {
  const [glyph, color] = GLYPH[row.result] || GLYPH.unknown;
  // FU-3 / ST-11: on the Battle chart a row is plain text — no tap, no focus, no lit state.
  const lit = !battle && litKey === row.key;
  const interactive = !battle && row.marks.length > 0;
  const El = interactive ? 'button' : 'div';
  return (
    <El
      {...(interactive ? { type: 'button', 'aria-pressed': lit, onClick: () => onRow(row) } : {})}
      data-check-row={row.key}
      data-check-result={row.result}
      style={{ ...bare, cursor: interactive ? 'pointer' : 'default', width: 'calc(100% + 20px)', margin: '0 -10px', padding: '11px 10px', minHeight: 44, borderRadius: 10, display: 'flex', gap: 10, alignItems: 'flex-start', background: lit ? tint(ST.ink, 7) : 'transparent', boxShadow: first || lit ? 'none' : `inset 0 1px 0 ${ST.hair}` }}
    >
      <span aria-hidden="true" style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, color, width: 12, flexShrink: 0, lineHeight: 1.5 }}>{glyph}</span>
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <span style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.35, color: row.result === 'quiet' ? ST.ink2 : ST.ink }}>
          {row.name}
          <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>{` — ${C.resultWords[row.result] ?? C.resultWords.unknown}`}</span>
        </span>
        <span style={{ ...mono(11.5, ST.ink2), display: 'flex', flexWrap: 'wrap', gap: '0 12px' }}>
          {row.sides.map(([v, k]) => <span key={`${k}${v}`}><b style={{ color: row.result === 'quiet' ? ST.ink2 : ST.ink, fontWeight: 700 }}>{v}</b>{k ? ` ${k}` : ''}</span>)}
        </span>
        <span style={{ fontSize: 12.5, color: ST.ink2, lineHeight: 1.45 }}>{row.def}</span>
      </span>
      {!battle && row.marks.length > 0 && <span style={{ display: 'flex', gap: 3, marginTop: 2 }}>{row.marks.map((n) => <MarkNumber key={n} n={n} lit={lit} />)}</span>}
    </El>
  );
}

/**
 * @param {{ body: object, readCard: object, litKey: string|null, onRow: (row) => void, battle?: boolean,
 *   note?: string|null }} p
 *   `readCard`: the strip model's read card (strip.js), shown first; `note`: FX-4's quiet line (1W with SMA on);
 *   `battle`: the Battle chart shows (ST-11) — no hint, rows plain text
 */
export default function ChartReadChecks({ body, readCard, litKey, onRow, battle = false, note = null }) {
  const model = checksOf(body);
  if (!model) return null;
  const groups = model.notRead ? model.groups.filter((g) => g.key === 'uptrend') : model.groups;
  return (
    <section aria-label={C.checksLabel} data-chart-read-checks={model.state} style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '12px 16px 20px' }}>
      {/* NR-2 (the build's browser run): the column is minmax(240px, 34%) of a box at most 900 px wide — 208 to 249 px
          inside its padding — under the full header's width, so its Read card takes the tight form at every size. */}
      {readCard && <ReadCard card={readCard} tight />}
      {(!battle || note) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {!battle && <span data-chart-read-hint style={mono(10.5, ST.ink2)}>{model.hint}</span>}
          {note && <span data-chart-read-weekly-note style={mono(10.5, ST.ink3)}>{note}</span>}
        </div>
      )}
      {groups.map((g) => (
        <section key={g.key} data-check-group={g.key} style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', marginBottom: 2 }}>
            <span style={eyebrow(g.quiet ? ST.ink3 : ST.ink2)}>{g.title}</span>
            {g.sub && <span style={mono(10.5, ST.ink3)}>{g.sub}</span>}
            {g.count && <span data-check-count style={{ ...mono(10.5, g.quiet ? ST.ink3 : ST.ink2), marginLeft: 'auto' }}>{g.count}</span>}
          </span>
          {g.rows.map((r, i) => <Row key={r.key} row={r} litKey={litKey} onRow={onRow} first={i === 0} battle={battle} />)}
        </section>
      ))}
      {model.notRead && (
        // ST-3: the patterns are not read outside an uptrend — one block, never failed rows.
        <section data-check-group="patterns" data-not-read style={{ display: 'flex', flexDirection: 'column', gap: 3, paddingTop: 12, borderTop: `1px solid ${ST.hair}` }}>
          <span style={{ fontSize: 13.5, fontWeight: 600, color: ST.ink2 }}>{C.notReadTitle}</span>
          <span style={{ fontSize: 12.5, color: ST.ink2, lineHeight: 1.45 }}>{C.notReadBody}</span>
        </section>
      )}
    </section>
  );
}
