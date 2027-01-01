// src/components/Flagship/wide/Page.jsx
//
// A STOCK'S OWN PAGE ON A WIDE SCREEN: it opens in the place of the tab, under
// the match and beside the Huddle. With room for two columns the plan stands at
// the left and its proof, the chart or the bombs, at the right. What the player
// can do about the stock stands in the Huddle.

import React, { useLayoutEffect, useRef } from 'react';
import { C, ONE_LINE, PAGE, TWO_LINES, digits, soft, tint, type } from '../gameStyle';
import { Views } from '../StockPage';
import AnalysisView from '../page/AnalysisView';
import BombView from '../page/BombView';
import ChartView from '../page/ChartView';
import { CloseButton } from '../parts/Buttons';
import { DirectionMark } from '../parts/Direction';
import { useDialog } from '../parts/useDialog';
import { pageModel } from '../model/pageModel';

/** With less room the name may take two rows, and only the mark says that the stock fits the direction. */
function Header({ page, direction, roomy, onClose }) {
  const { symbol, name, inDirection, price, change } = page, ink = change?.up ? C.up : C.down;
  return (
    <header style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 14, height: 62, padding: '0 8px 0 22px', borderBottom: `1px solid ${C.line}` }}>
      <h1 style={{ margin: 0, ...type(26, 32, 800, -0.03) }}>{symbol}</h1>
      <span style={{ minWidth: 0, color: C.ink2, ...(roomy ? { ...type(16, 22), ...ONE_LINE } : { ...type(14, 17), ...TWO_LINES }) }}>{name}</span>
      {inDirection && <span style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 5, ...type(13.5, 18, 600), color: C.you, whiteSpace: 'nowrap' }}><DirectionMark id={direction} size={16} label={roomy ? undefined : 'In your direction'} />{roomy && 'In your direction'}</span>}
      <span style={{ flex: 'none', marginLeft: 'auto', ...digits(17, 22, 700, -0.02) }}>{price}</span>
      {change && <span style={{ flex: 'none', height: 30, padding: '0 12px', borderRadius: 15, background: soft(ink, 14), color: ink, ...digits(13, 30) }}><span role="img" aria-label={change.up ? 'up' : 'down'}>{change.up ? '\u25b2' : '\u25bc'}</span> {change.text}</span>}
      <CloseButton onPress={onClose} label={`Close ${symbol}`} />
    </header>
  );
}

const VIEWS = { padding: '10px 14px' };
const COLUMN = { minWidth: 0, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', overscrollBehavior: 'contain' };

export default function Page({ facts, ui, on, roomy, more = null }) {
  const box = useRef(null), left = useRef(null), right = useRef(null), { symbol, tab } = ui.page, page = pageModel(facts, symbol, ui);
  /** With two columns the plan always stands at the left, so its proof opens on the bombs while the team argues about it, else on the chart. */
  const view = roomy && tab === 'plan' ? (page.tie ? 'bombs' : 'chart') : tab;
  useDialog(box, on.close, false);
  useLayoutEffect(() => { if (left.current) left.current.scrollTop = 0; }, [symbol]);
  useLayoutEffect(() => { if (right.current) right.current.scrollTop = 0; }, [symbol, view]);

  const plan = () => <AnalysisView facts={facts} page={page} opened={ui.opened} on={on} more={more} />, proof = () => (view === 'chart' ? <ChartView key={symbol} facts={facts} page={page} wide /> : <BombView key={symbol} facts={facts} page={page} />);
  return (
    <section ref={box} role="dialog" aria-label={page.name ? `${symbol}, ${page.name}` : symbol} tabIndex={-1} style={{ position: 'absolute', inset: '8px 24px 20px', maxWidth: PAGE, margin: '0 auto', display: 'flex', flexDirection: 'column', borderRadius: 24, border: `1px solid ${tint('white', 16)}`, background: C.panel, overflow: 'hidden', outline: 'none', animation: 'fg-fade .22s ease-out both' }}>
      <Header page={page} direction={facts.loadout.direction} roomy={roomy} onClose={on.close} />
      {roomy ? (
        <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'minmax(360px, 46fr) minmax(0, 54fr)' }}>
          <div ref={left} data-scroll="bar" style={{ ...COLUMN, borderRight: `1px solid ${C.line}` }}>{plan()}</div>
          <div style={{ minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}><Views views={['chart', 'bombs']} named view={view} onView={on.view} style={VIEWS} /><div ref={right} data-scroll="bar" style={{ ...COLUMN, flex: 1 }}>{proof()}</div></div>
        </div>
      ) : (
        <><Views named view={view} onView={on.view} style={VIEWS} /><div ref={right} data-scroll="bar" style={{ ...COLUMN, flex: 1 }}>{view === 'plan' ? plan() : proof()}</div></>
      )}
    </section>
  );
}
