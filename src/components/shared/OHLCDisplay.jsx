import React from 'react';

const formatVol = (v) => {
  if (!v) return '';
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(1)}K`;
  return v.toString();
};

const labelStyle = { color: 'rgba(255,255,255,0.4)' };
const valueStyle = { color: '#e6edf3' };
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

// `showUnavailable` (opt-in; StockChart passes it only for controlled held
// research — SHADOW_CPU_PLACEHOLDER_PRICE_SPEC_V1_6.md E-1 item 31): a field
// that is not a finite number reads "—", and the close is coloured neutrally
// unless both open and close are known. Absent, the output is unchanged.
// `right` (opt-in; StockChart passes the measured price scale's width plus a
// gap \u2014 FX-10, 19 Nov 2026): the row stops that far from the right edge and
// wraps, so its last field never runs under the price scale on a narrow
// screen. Absent, the output is unchanged.
// `rowRef` (opt-in; StockChart passes it only while the Chart view's read draws its marks — FU-6, 2 Dec 2026): the row's
// element, so the price scale can keep its height clear of the marks. A ref renders nothing: the output is unchanged.
// `line` (opt-in; StockChart passes it only on the Chart view's read path while no bar is touched — ST-9, 3 Dec 2026):
// a node drawn in the row's own box in place of O / H / L / C. Absent, the output is unchanged.
// `ghost` (opt-in; StockChart passes it only beside a top line while the read's marks are drawn — review RS2-3): the
// O / H / L / C row laid out but not seen and not read, so its height is measured at rest. Absent, the output is unchanged.
const OHLCDisplay = ({ data, showUnavailable = false, right = null, rowRef = null, line = null, ghost = false }) => {
  if (line != null) {
    const boundLine = isNum(right) && right >= 0;
    return (
      <div ref={rowRef} data-plot-top-line style={{
        position: 'absolute', top: '8px', left: '8px', ...(boundLine ? { right: `${right}px` } : {}),
        zIndex: 10, display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: '5px', rowGap: '2px',
        fontSize: '11px', fontFamily: 'monospace', color: labelStyle.color, pointerEvents: 'none',
      }}>
        {line}
      </div>
    );
  }
  if (!data) return null;
  const isGreen = data.close >= data.open;
  const changeColor = showUnavailable && !(isNum(data.open) && isNum(data.close))
    ? valueStyle.color
    : (isGreen ? '#00ff88' : '#ff4757');
  const fmt = (v) => (showUnavailable && !isNum(v) ? '\u2014' : v?.toFixed(2));
  const bound = isNum(right) && right >= 0;

  return (
    <div ref={rowRef} {...(ghost ? { 'aria-hidden': true, 'data-ohlc-ghost': '' } : {})} style={{
      ...(ghost ? { visibility: 'hidden' } : {}),
      position: 'absolute',
      top: '8px',
      left: '8px',
      ...(bound ? { right: `${right}px`, flexWrap: 'wrap', rowGap: '2px' } : {}),
      zIndex: 10,
      display: 'flex',
      gap: '12px',
      fontSize: '11px',
      fontFamily: 'monospace',
      pointerEvents: 'none',
    }}>
      <span><span style={labelStyle}>O</span> <span style={valueStyle}>{fmt(data.open)}</span></span>
      <span><span style={labelStyle}>H</span> <span style={valueStyle}>{fmt(data.high)}</span></span>
      <span><span style={labelStyle}>L</span> <span style={valueStyle}>{fmt(data.low)}</span></span>
      <span><span style={labelStyle}>C</span> <span style={{ color: changeColor }}>{fmt(data.close)}</span></span>
      {data.volume > 0 && (
        <span><span style={labelStyle}>Vol</span> <span style={valueStyle}>{formatVol(data.volume)}</span></span>
      )}
    </div>
  );
};

export default OHLCDisplay;
