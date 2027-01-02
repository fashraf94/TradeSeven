// src/components/Flagship/StockPage.jsx
//
// A STOCK'S OWN PAGE, over everything else: the app's research window as the
// game uses it. Its plan is the Analysis view, the Chart and BaggerBomb views
// show that same plan's prices, and the one thing the player can do here stays
// at the foot.

import React, { useLayoutEffect, useRef } from 'react';
import { ChevronRight } from 'lucide-react';
import { C, TWO_LINES, WAY, digits, glide, soft, tint, type, wash } from './gameStyle';
import Spoken from './Spoken';
import ActionButton from './parts/ActionButton';
import { CloseButton } from './parts/Buttons';
import { DirectionMark } from './parts/Direction';
import { Figure } from './parts/Figure';
import Over from './parts/Over';
import PickClock from './parts/PickClock';
import AnalysisView from './page/AnalysisView';
import BombView from './page/BombView';
import ChartView from './page/ChartView';
import { pageModel } from './model/pageModel';

const VIEWS = [{ id: 'plan', name: 'Analysis', lit: C.teal }, { id: 'chart', name: 'Chart', lit: C.teal }, { id: 'bombs', name: 'BaggerBomb', mark: '\ud83d\udca3', lit: C.amber }];

/** What the stock did today. A move that reads 0.0% has no arrow and no color. */
export const Change = ({ change: { text, way }, height = 26, pad = 9, size = 11.5 }) => (
  <span style={{ flex: 'none', height, padding: `0 ${pad}px`, borderRadius: height / 2, background: soft(WAY[way], 14), color: WAY[way], ...digits(size, height) }}>{way !== 0 && <span role="img" aria-label={way > 0 ? 'up' : 'down'}>{way > 0 ? '\u25b2' : '\u25bc'}</span>}{way !== 0 && ' '}{text}</span>
);

function Header({ page, direction, onClose }) {
  const { symbol, name, inDirection, price, change, clock } = page;
  return (
    <header style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 8, height: 54, padding: '0 4px 0 16px' }}>
      <h1 style={{ margin: 0, ...type(18, 24, 800, -0.01) }}>{symbol}</h1>
      <span style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ minWidth: 0, ...type(14, 16), color: C.ink2, ...TWO_LINES }}>{name}</span>{inDirection && <DirectionMark id={direction} size={15} label="Fits your direction" />}</span>
      <span style={{ flex: 'none', ...digits(14, 20, 700, -0.02) }}>{price}</span>
      {change && <Change change={change} />}
      {clock !== null && <PickClock seconds={clock} size={38} style={{ marginLeft: 4 }} />}
      <CloseButton onPress={onClose} />
    </header>
  );
}

/** The views of the same plan. On a wide screen the bombs have room for their name. */
export const Views = ({ views = ['plan', 'chart', 'bombs'], named = false, view, onView, style }) => (
  <div role="group" aria-label="Views" style={{ flex: 'none', display: 'grid', gridTemplateColumns: `repeat(${views.length}, minmax(0, 1fr))`, gap: 8, padding: '0 14px 12px', borderBottom: `1px solid ${C.line}`, ...style }}>
    {VIEWS.filter(({ id }) => views.includes(id)).map(({ id, name, mark, lit }) => {
      const on = view === id;
      return <button key={id} type="button" onClick={() => onView(id)} aria-pressed={on} aria-label={mark && name} style={{ height: 44, padding: 0, borderRadius: 22, border: `1px solid ${on ? 'transparent' : tint('white', 13)}`, background: on ? lit : 'transparent', color: on ? C.onInk : C.ink2, cursor: 'pointer', transition: glide('background', 0.2) }}><span style={type(14, 18, 700)}>{!mark ? name : named ? `${mark} ${name}` : mark}</span></button>;
    })}
  </div>
);

/** The part of a page that shows one of the views. The keyboard can stand on it and scroll it, because a view without a button has to be read to its end too. */
export const ViewPart = ({ view, box, bar = true, style, children }) => (
  <div ref={box} data-scroll={bar ? 'bar' : true} tabIndex={0} role="region" aria-label={VIEWS.find(({ id }) => id === view).name} style={{ minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', outlineOffset: -2, ...style }}>{children}</div>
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
    {actions.map((action) => <ActionButton key={action.id} action={action} onAct={onAct} />)}
  </div>
);

/**
 * @param {Object} o
 * @param {Object} o.ui   where the player is (uiState.js); ui.page is { symbol, tab }
 * @param {string} [o.said] what a screen reader says by itself
 * @param {Object} o.on   what can be done here: act, see, view, close, and what the Analysis view asks for
 * @param {React.ReactNode} [o.more]  what follows at the end of Analysis
 */
export default function StockPage({ facts, ui, said = '', on, calm = false, more = null }) {
  const scroller = useRef(null), { symbol, tab } = ui.page, page = pageModel(facts, symbol, ui), { alert, actions } = page;
  useLayoutEffect(() => { if (scroller.current) scroller.current.scrollTop = 0; }, [symbol, tab]);
  return (
    <Over label={page.name ? `${symbol}, ${page.name}` : symbol} onClose={on.close} calm={calm}>
      <Spoken text={said} />
      <Header page={page} direction={facts.loadout.direction} onClose={on.close} />
      <Views view={tab} onView={on.view} />
      <ViewPart view={tab} box={scroller} bar={false} style={{ flex: 1 }}>
        {tab === 'chart' ? <ChartView facts={facts} page={page} calm={calm} /> : tab === 'bombs' ? <BombView facts={facts} page={page} /> : <AnalysisView facts={facts} page={page} opened={ui.opened} calm={calm} on={on} more={more} />}
      </ViewPart>
      {alert && <Waiting text={alert.text} coach={facts.coach.id} onPress={() => on.see(alert.symbol)} />}
      {actions.length > 0 && <Actions actions={actions} onAct={(id) => on.act(id, page)} />}
    </Over>
  );
}
