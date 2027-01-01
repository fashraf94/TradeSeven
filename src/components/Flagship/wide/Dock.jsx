// src/components/Flagship/wide/Dock.jsx
//
// THE HUDDLE ON A WIDE SCREEN: it stands at the right of every page, from the
// loadout to the record, and always talks about what is on the page beside it.

import React, { useLayoutEffect, useRef } from 'react';
import { C, DOCK, tint, type, wash } from '../gameStyle';
import { useKeepFocus } from '../parts/useDialog';

/**
 * @param {Object} o
 * @param {string} o.topic what it talks about: a new one starts at the top
 * @param {React.ReactNode} [o.side] what stands at the right of its head
 * @param {React.ReactNode} [o.foot] what stays under it while it scrolls
 */
export default function Dock({ title = 'Huddle', topic, side = null, foot = null, children }) {
  const box = useRef(null), scroller = useRef(null);
  useKeepFocus(box, topic);
  useLayoutEffect(() => { if (scroller.current) scroller.current.scrollTop = 0; }, [topic]);
  return (
    <aside ref={box} aria-label={title} tabIndex={-1} style={{ flex: 'none', width: DOCK, display: 'flex', flexDirection: 'column', borderLeft: `1px solid ${tint('white', 10)}`, background: `linear-gradient(180deg, ${wash('teal', 6)} 0%, ${C.ground} 70%)`, outline: 'none' }}>
      <div style={{ flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, height: 60, padding: '0 16px 0 18px' }}><h1 style={{ margin: 0, ...type(19, 24, 800, -0.02) }}>{title}</h1>{side}</div>
      <div ref={scroller} data-scroll="bar" style={{ position: 'relative', flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', padding: '0 16px 20px' }}>{children}</div>
      {foot && <div style={{ flex: 'none', padding: '10px 16px 16px' }}>{foot}</div>}
    </aside>
  );
}
