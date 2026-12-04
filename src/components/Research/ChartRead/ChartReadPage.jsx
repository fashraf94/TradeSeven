// src/components/Research/ChartRead/ChartReadPage.jsx
//
// The Chart view's read — THE PAGE UNDER THE STRIP (build prompt of 3 Dec 2026, ST-10; round 7 B "below the strip"):
// the other reading and what separates them; today so far, as its full sentence (CP-3; the plot's top line is its short
// form, ST-9); the context that is not part of the check (the sector rank, read once with the existing hook, PG-9); the
// footer. Nothing here points at a mark, so the chart may scroll away above it. On a wide screen the same page sits
// under the chart (ST-13). Every word is the model's (chartRead.js checksOf / readLineOf → chartReadCopy.js).

import React from 'react';
import { ST, MONO } from '../Sheet/sheetTheme.js';
import useTechnicalScore from '../useTechnicalScore.js';
import { checksOf } from './chartRead.js';
import { sectorOf } from './ChartReadChecks.jsx';

const eyebrow = (color) => ({ fontFamily: MONO, fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 700, color, whiteSpace: 'nowrap' });
const mono = (size, color) => ({ fontFamily: MONO, fontSize: size, color, lineHeight: 1.45 });

/**
 * @param {{ body: object, symbol: string, today: string|null }} p   `today`: the read line's full today-so-far sentence
 */
export default function ChartReadPage({ body, symbol, today = null }) {
  const { data } = useTechnicalScore(symbol);
  const model = checksOf(body, { sector: sectorOf(data) });
  if (!model) return null;
  const [other, separates] = model.other;
  return (
    <section data-chart-read-page-body style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '16px 16px 20px', borderBottom: `1px solid ${ST.hair}` }}>
      <section data-other-reading style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={eyebrow(ST.ink2)}>{other.title}</span>
        <span style={{ fontSize: 14, lineHeight: 1.45, color: ST.ink, fontWeight: 600 }}>{other.text}</span>
        <span data-other-separates style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={eyebrow(ST.ink3)}>{separates.title}</span>
          <span style={{ fontSize: 13.5, lineHeight: 1.45, color: ST.ink2 }}>{separates.text}</span>
        </span>
      </section>
      {/* CP-3: today so far — the header's price against the record's marks; no glyph, never part of the check (TD-5). */}
      {today && <span data-chart-read-today style={{ ...mono(11.5, ST.ink2), paddingTop: 14, borderTop: `1px solid ${ST.hair}` }}>{today}</span>}
      <section data-check-group="context" style={{ display: 'flex', flexDirection: 'column', gap: 3, paddingTop: 14, borderTop: `1px solid ${ST.hair}` }}>
        <span style={eyebrow(ST.ink3)}>{model.context.title}</span>
        <span style={{ fontSize: 14, fontWeight: 600, color: ST.ink }}>{model.context.name}</span>
        <span data-sector-rank style={mono(11.5, ST.ink2)}>{model.context.value}</span>
        <span style={{ fontSize: 12.5, color: ST.ink2, lineHeight: 1.45 }}>{model.context.def}</span>
      </section>
      <div data-chart-read-foot style={{ display: 'flex', flexDirection: 'column', gap: 3, paddingTop: 14, borderTop: `1px solid ${ST.hair}` }}>
        {model.foot.map((f, i) => <span key={f} style={mono(10.5, i ? ST.ink3 : ST.ink2)}>{f}</span>)}
      </div>
    </section>
  );
}
