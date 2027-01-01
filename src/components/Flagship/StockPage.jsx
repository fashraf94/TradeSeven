// src/components/Flagship/StockPage.jsx
//
// A STOCK'S OWN PAGE, over everything else: the app's research window as the
// game uses it. Its plan is the Analysis view, the Chart and BaggerBomb views
// show that same plan's prices, and the one thing the player can do here stays
// at the foot.

import React, { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight } from 'lucide-react';
import { C, LAYER, ONE_LINE, digits, glide, soft, tint, type, wash } from './gameStyle';
import { CloseButton } from './parts/Buttons';
import { DirectionMark } from './parts/Direction';
import { Figure } from './parts/Figure';
import { useDialog } from './parts/useDialog';
import AnalysisView from './page/AnalysisView';
import BombView from './page/BombView';
import ChartView from './page/ChartView';
import { pageModel } from './model/pageModel';

const VIEWS = [{ id: 'plan', text: 'Analysis', lit: C.teal }, { id: 'chart', text: 'Chart', lit: C.teal }, { id: 'bombs', text: '\ud83d\udca3', label: 'BaggerBomb', lit: C.amber }];
const ACTIONS = {
  primary: { background: C.teal, color: C.onTeal }, gold: { background: C.gold, color: C.onGold }, you: { background: C.you, color: C.onYou }, ghost: { borderColor: tint('white', 26) },
  watching: { borderColor: tint('teal', 50), background: tint('teal', 14), color: C.teal }, off: { background: tint('white', 7), color: C.ink2, cursor: 'default' },
};

function Header({ page, direction, onClose }) {
  const { symbol, name, inDirection, price, change } = page, ink = change?.up ? C.up : C.down;
  return (
    <header style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 8, height: 54, padding: '0 4px 0 16px' }}>
      <h1 style={{ margin: 0, ...type(18, 24, 800, -0.01) }}>{symbol}</h1>
      <span style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ minWidth: 0, ...type(14, 20), color: C.ink2, ...ONE_LINE }}>{name}</span>{inDirection && <DirectionMark id={direction} size={15} label="Fits your direction" />}</span>
      <span style={{ flex: 'none', ...digits(14, 20, 700, -0.02) }}>{price}</span>
      {change && <span style={{ flex: 'none', height: 26, padding: '0 9px', borderRadius: 13, background: soft(ink, 14), color: ink, ...digits(11.5, 26) }}><span role="img" aria-label={change.up ? 'up' : 'down'}>{change.up ? '\u25b2' : '\u25bc'}</span> {change.text}</span>}
      <CloseButton onPress={onClose} />
    </header>
  );
}

/** The three views of the same plan. */
const Views = ({ view, onView }) => (
  <div role="group" aria-label="Views" style={{ flex: 'none', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, padding: '0 14px 12px', borderBottom: `1px solid ${C.line}` }}>
    {VIEWS.map(({ id, text, label, lit }) => {
      const on = view === id;
      return <button key={id} type="button" onClick={() => onView(id)} aria-pressed={on} aria-label={label} style={{ height: 44, padding: 0, borderRadius: 22, border: `1px solid ${on ? 'transparent' : tint('white', 13)}`, background: on ? lit : 'transparent', color: on ? C.onInk : C.ink2, cursor: 'pointer', transition: glide('background', 0.2) }}><span style={type(14, 18, 700)}>{text}</span></button>;
    })}
  </div>
);

/** The two agents wait for an answer about another stock: one tap to it. */
const Waiting = ({ text, coach, onPress }) => (
  <div style={{ flex: 'none', padding: 8, paddingInline: 16, borderTop: `1px solid ${C.line}`, background: C.card }}>
    <button type="button" onClick={onPress} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', height: 46, padding: '0 14px 0 6px', borderRadius: 12, border: `1.5px solid ${C.gold}`, background: wash('gold', 17), textAlign: 'left', cursor: 'pointer' }}>
      <span style={{ flex: 'none', display: 'flex' }}><Figure size={38} style={{ margin: '-4px -13px -4px -4px' }} /><Figure coach={coach} size={34} style={{ margin: '-2px 0' }} /></span>
      <span style={{ flex: 1, minWidth: 0, ...type(13.5, 18, 600) }}>{text}</span><ChevronRight aria-hidden="true" size={16} strokeWidth={2.6} style={{ flex: 'none', color: C.gold }} />
    </button>
  </div>
);

const Actions = ({ actions, onAct }) => (
  <div style={{ flex: 'none', display: 'grid', gridTemplateColumns: `repeat(${actions.length}, minmax(0, 1fr))`, gap: 8, padding: '10px 14px calc(16px + env(safe-area-inset-bottom, 0px))', borderTop: `1px solid ${C.line}`, background: C.card }}>
    {actions.map(({ id, text, kind }) => (
      <button key={id} type="button" onClick={() => onAct(id)} disabled={kind === 'off'} aria-pressed={id === 'watch' ? kind === 'watching' : undefined}
        style={{ minWidth: 0, height: 50, padding: '0 6px', borderRadius: 12, border: '1.5px solid transparent', background: 'transparent', cursor: 'pointer', ...ACTIONS[kind] }}><span style={{ ...type(14.5, 18, 700, -0.01), whiteSpace: 'nowrap' }}>{text}</span></button>
    ))}
  </div>
);

/**
 * @param {Object} o
 * @param {Object} o.ui   where the player is (uiState.js); ui.page is { symbol, tab }
 * @param {Object} o.on   what can be done here: act, see, view, close, and what the Analysis view asks for
 * @param {React.ReactNode} [o.more]  what follows at the end of Analysis
 */
export default function StockPage({ facts, ui, on, calm = false, more = null }) {
  const box = useRef(null), scroller = useRef(null), { symbol, tab } = ui.page, page = pageModel(facts, symbol, ui), { alert, actions } = page;
  useDialog(box, on.close);
  useLayoutEffect(() => { if (scroller.current) scroller.current.scrollTop = 0; }, [symbol, tab]);
  return createPortal(
    <div ref={box} data-flagship data-calm={calm || undefined} role="dialog" aria-modal="true" aria-label={page.name ? `${symbol}, ${page.name}` : symbol} tabIndex={-1}
      style={{ position: 'fixed', inset: 0, zIndex: LAYER.over, display: 'flex', flexDirection: 'column', paddingTop: 'env(safe-area-inset-top, 0px)', background: C.panel, outline: 'none', animation: 'fg-sheet .24s ease-out both' }}>
      <Header page={page} direction={facts.loadout.direction} onClose={on.close} />
      <Views view={tab} onView={on.view} />
      <div ref={scroller} data-scroll style={{ flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain' }}>
        {tab === 'chart' ? <ChartView key={symbol} facts={facts} page={page} /> : tab === 'bombs' ? <BombView key={symbol} facts={facts} page={page} /> : <AnalysisView facts={facts} page={page} opened={ui.opened} on={on} more={more} />}
      </div>
      {alert && <Waiting text={alert.text} coach={facts.coach.id} onPress={() => on.see(alert.symbol)} />}
      {actions.length > 0 && <Actions actions={actions} onAct={(id) => on.act(id, page)} />}
    </div>,
    document.body,
  );
}
