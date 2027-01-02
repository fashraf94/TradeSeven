// src/components/Flagship/parts/Buttons.jsx
//
// The game's buttons. The app gives every button 16px text with !important
// (src/index.css), so the words always sit in a span that carries their size.

import React from 'react';
import { ChevronRight, X } from 'lucide-react';
import { C, ONE_LINE, TOUCH, tint, type } from '../gameStyle';

const KINDS = {
  primary: { box: { height: 52, borderRadius: 16, border: 0, background: C.teal, color: C.onTeal }, text: type(16, 20, 700) },
  ghost: { box: { height: 46, borderRadius: 16, border: `1.5px solid ${tint('white', 20)}`, background: 'transparent' }, text: type(14.5, 20, 600) },
  plain: { box: { height: TOUCH, border: 0, background: 'transparent', color: C.ink2 }, text: type(14, 20, 600) },
  see: { box: { height: 46, borderRadius: 16, border: `1.5px solid ${tint('white', 26)}`, background: tint('white', 5) }, text: type(14.5, 20, 700) },
};

export function Button({ kind = 'primary', children, onPress, label, disabled = false, pressed, wide = true, style, text, arrow = kind === 'see' }) {
  const { box, text: own } = KINDS[kind];
  return (
    <button type="button" onClick={onPress} aria-label={label} aria-pressed={pressed} disabled={disabled}
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, width: wide ? '100%' : undefined, minWidth: 0, padding: '0 5px', cursor: disabled ? 'default' : 'pointer', ...box, ...style }}>
      <span style={{ ...own, ...ONE_LINE, ...text }}>{children}</span>
      {arrow && <ChevronRight aria-hidden="true" size={15} strokeWidth={2.6} style={{ flex: 'none', marginRight: -4 }} />}
    </button>
  );
}

/** Words that break after their comma, and only there, where a phone has no room for them on one line: "Sign NRG, drop HOOD". */
export const AtComma = ({ children }) => children.split(', ').map((part, n, { length }) => <React.Fragment key={part}>{n > 0 && ' '}<span style={{ display: 'inline-block' }}>{n < length - 1 ? `${part},` : part}</span></React.Fragment>);

/** A word you can press inside a line of text: Undo, See them. Its hit area is as big as a thumb. */
export function Link({ children, onPress, size = 13.5, style }) {
  return (
    <button type="button" onClick={onPress} style={{ flex: 'none', margin: '-13px 0', padding: '13px 10px', border: 0, background: 'transparent', color: C.ink, cursor: 'pointer', ...style }}>
      <span style={{ ...type(size, 18, 700), textDecoration: 'underline', textUnderlineOffset: 3 }}>{children}</span>
    </button>
  );
}

export function CloseButton({ onPress, label = 'Close', style }) {
  return (
    <button type="button" onClick={onPress} aria-label={label} style={{ flex: 'none', width: TOUCH, height: TOUCH, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, border: 0, background: 'transparent', color: C.ink2, cursor: 'pointer', ...style }}>
      <X aria-hidden="true" size={19} strokeWidth={2.4} />
    </button>
  );
}

/**
 * A few choices on one line, one of them on: Safe, Balanced, Bold; Group, Cup.
 * @param {Array<{ id: string, label: string, line?: string, color?: string, onColor?: string, before?: Function }>} options `line` is a smaller one under the label
 */
export function Choices({ options, value, onPick, label, height = 38, size = 13, on = tint('white', 14), onInk = C.ink, radius = 13, style }) {
  return (
    <div role="group" aria-label={label} style={{ display: 'grid', gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`, gap: 3, padding: 3, borderRadius: radius, background: tint('white', 7), ...style }}>
      {options.map((o) => {
        const lit = o.id === value, ink = lit ? o.onColor || onInk : C.ink2;
        return (
          <button key={o.id} type="button" onClick={() => onPick(o.id)} aria-pressed={lit}
            style={{ minWidth: 0, height, padding: '0 6px', border: 0, borderRadius: radius - 3, background: lit ? o.color || on : 'transparent', color: ink, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, cursor: 'pointer' }}>
            {o.before?.(ink)}<span style={{ ...type(size, 18, 700), whiteSpace: 'nowrap' }}>{o.label}{o.line && <span style={{ display: 'block', ...type(12, 15) }}>{o.line}</span>}</span>
          </button>
        );
      })}
    </div>
  );
}
