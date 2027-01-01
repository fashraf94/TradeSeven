// src/components/Flagship/page/ChartView.jsx
//
// A STOCK'S PAGE, CHART: the app's own candles (src/components/Research/
// StockChart.jsx), with the plan's get-out and bank price drawn on them the way
// the app draws a plan's stop and target. Under it, what those two prices risk
// and pay, and what the coach looks for.

import React, { Component, Suspense, lazy, useMemo, useState } from 'react';
import { readToken } from '../../../theme/cssTokens';
import { planRoomPx } from '../../Research/ChartRead/ruleMarksPrimitive.js';
import { C, EYEBROW, MONO, digits, type } from '../gameStyle';
import { Button } from '../parts/Buttons';
import { useLowWindow, useMedia } from '../parts/useMedia';
import { Heading } from '../parts/Voice';
import { chartModel, levelsModel } from '../model/chartModel';
import { Checks } from './AnalysisView';

/** The chart's library is large and most visits never open this view, so it comes in a file of its own. A file that did not come has to be asked for again. */
const askForChart = () => lazy(() => import('../../Research/StockChart'));
const chartFile = { StockChart: askForChart() };
/** How high the candles stand: on a wide screen they take what the window has left under the match. */
const HEIGHT = 340, LOW = 280, TALL = 420;
/** The room the chart keeps at the right for the plan's own words. */
const PLAN_ROOM = planRoomPx(['Get out', 'Bank']);

/** What stands in the chart's place while there is none. */
const NoChart = ({ height, words, children }) => <div style={{ height: height + 50, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, ...type(14, 20), color: C.ink2 }}><span role="status">{words}</span>{children}</div>;

/** A chart that does not load or cannot be drawn leaves the rest of the page, and the game, as they are. */
class Guard extends Component {
  state = { broken: false };

  static getDerivedStateFromError() { return { broken: true }; }

  render() { return this.state.broken ? this.props.instead : this.props.children; }
}

function Candles({ facts, page, height }) {
  const [timeframe, setTimeframe] = useState('1D'), [tries, setTries] = useState(0), { StockChart } = chartFile;
  /** The button goes away with it, so the keyboard goes to the view it stands in. */
  const again = ({ currentTarget }) => { currentTarget.closest('[tabindex]')?.focus({ preventScroll: true }); chartFile.StockChart = askForChart(); setTries(tries + 1); };
  // the app's chart is built anew for every new object it is given, so it gets one only when something in it has changed: the pick clock ticks every second
  const now = JSON.stringify(chartModel(facts, page, timeframe)), chart = useMemo(() => JSON.parse(now), [now]), waitsFor = chart?.waitsFor ?? null;
  const lines = useMemo(() => (waitsFor === null ? null : [{ id: 'starts', price: waitsFor, color: readToken('gold'), title: 'Starts', group: 'record', emphasis: true }]), [waitsFor]);
  if (!chart) return <NoChart height={height} words="No candles yet" />;
  const { bars, newestFirst, average, levels, marks } = chart;
  return (
    <Guard key={tries} instead={<NoChart height={height} words="The chart did not load"><Button kind="ghost" onPress={again} style={{ width: 132 }}>Try again</Button></NoChart>}>
      <Suspense fallback={<NoChart height={height} words="Loading the chart" />}>
        <StockChart ohlcvData={bars} rawData={newestFirst} timeframe={timeframe} onTimeframeChange={setTimeframe} levels={levels} smaData={average} height={height} readPath recentBars planRoom={marks ? PLAN_ROOM : undefined} ruleMarks={marks} priceLines={lines} />
      </Suspense>
    </Guard>
  );
}

const Level = ({ name, ink, value, line }) => <div><div style={{ ...EYEBROW, fontSize: 11, color: ink }}>{name}</div><div style={{ marginTop: 3, ...digits(18, 23, 700, -0.02) }}>{value}</div>{line && <div style={{ ...digits(11.5, 16, 500), color: C.ink2 }}>{line}</div>}</div>;

function Levels({ levels, empty }) {
  if (!levels) return <><div style={type(15, 20, 700)}>{empty.title}</div><div style={{ marginTop: 3, ...type(13, 18), color: C.ink2 }}>{empty.line}</div></>;
  return (
    <>
      <Heading ink={C.ink2} side={levels.from}>The plan&apos;s levels</Heading>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12, marginTop: 10 }}><Level name="Get out" ink={C.out} value={levels.out} line={`risk ${levels.risk}`} /><Level name="Bank" ink={C.bank} value={levels.bank} line={levels.reward && `reward ${levels.reward}`} /></div>
      {levels.ratio && <div style={{ marginTop: 11, ...type(15, 20, 700) }}>Reward against risk<span style={{ marginLeft: 11, fontFamily: MONO }}>{levels.ratio}</span></div>}
      <div style={{ marginTop: 5, ...type(13, 18), color: C.ink2 }}>This is the plan itself. Coach banks and gets out at these prices.</div>
    </>
  );
}

export default function ChartView({ facts, page, wide = false }) {
  const [card, setCard] = useState('levels'), { levels, empty, note, checks, checkLine, found } = levelsModel(facts, page), low = useLowWindow(), tall = useMedia('(min-height: 960px)'), height = !wide ? HEIGHT : low ? LOW : tall ? TALL : HEIGHT;
  const tab = (id, name, line) => (
    <button type="button" onClick={() => setCard(id)} aria-pressed={card === id} style={{ height: 54, padding: 0, border: 0, borderBottom: `2.5px solid ${card === id ? C.teal : 'transparent'}`, background: 'transparent', color: card === id ? C.ink : C.ink2, cursor: 'pointer' }}>
      <span style={{ display: 'block', ...type(14, 18, 700) }}>{name}</span><span style={{ display: 'block', ...digits(11, 14, 500) }}>{line}</span>
    </button>
  );
  return (
    <div>
      <div style={{ padding: '4px 0 0' }}><Candles facts={facts} page={page} height={height} /></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', padding: '0 14px', borderTop: `1px solid ${C.line}`, borderBottom: `1px solid ${C.line}` }}>{tab('levels', 'Levels', note)}{tab('checks', 'Coach checks', found)}</div>
      <div style={{ padding: '12px 14px 18px' }}>
        <div style={{ padding: '13px 14px 14px', borderRadius: 12, background: C.card }}>
          {card === 'levels' ? <Levels levels={levels} empty={empty} /> : <><Checks checks={checks} size={14} gap={9} /><div style={{ marginTop: 11, ...type(13, 18), color: C.ink2 }}>{checkLine}</div></>}
        </div>
      </div>
    </div>
  );
}
