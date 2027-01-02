// src/components/Flagship/page/ChartView.jsx
//
// A STOCK'S PAGE, CHART: the app's own candles (src/components/Research/
// StockChart.jsx), with the plan's get-out and bank price drawn on them the way
// the app draws a plan's stop and target. Under it, every pattern the game looks
// for, each one to play in the candles' place, what the two prices risk and pay,
// and what the coach looks for.

import React, { Component, Suspense, lazy, useMemo, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { readToken } from '../../../theme/cssTokens';
import { planRoomPx } from '../../Research/ChartRead/ruleMarksPrimitive.js';
import { C, EYEBROW, META, MONO, digits, soft, tint, type } from '../gameStyle';
import { Button, Link } from '../parts/Buttons';
import PatternPlay from '../parts/PatternPlay';
import { Boldness } from '../parts/PlanParts';
import { useLowWindow, useMedia } from '../parts/useMedia';
import { Heading } from '../parts/Voice';
import { chartModel, levelsModel } from '../model/chartModel';
import { patternsModel } from '../model/patternModel';
import { replayOf } from '../model/replayModel';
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

/** One pattern to play: what it saw on this chart, or the check that ended it. */
const PatternRow = ({ row: { id, name, style, bold, there, rests, line, steps }, on, onPlay }) => (
  <button type="button" data-pattern={id} onClick={onPlay} aria-pressed={on} aria-label={`Play ${name}, ${style}${rests ? ', the plan rests on it' : ''}, ${steps} checks hold. ${line}`}
    style={{ display: 'grid', gridTemplateColumns: '32px minmax(0, 1fr) auto', alignItems: 'start', gap: 11, width: '100%', minHeight: 56, padding: '9px 0 10px', border: 0, borderTop: `1px solid ${C.line}`, background: 'transparent', textAlign: 'left', cursor: 'pointer' }}>
    <span aria-hidden="true" style={{ width: 32, height: 32, marginTop: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', border: `1.5px solid ${there ? C.gold : tint('white', 24)}`, background: on ? C.gold : there ? soft(C.gold, 14) : 'transparent', color: on ? C.onGold : there ? C.gold : C.ink2 }}><Play size={13} fill="currentColor" strokeWidth={1.5} style={{ marginLeft: 2 }} /></span>
    <span style={{ minWidth: 0 }}>
      <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0 8px' }}><span style={{ ...type(14.5, 19, 700), color: there ? C.ink : C.ink2 }}>{name}</span><span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, ...type(12, 16, 600), color: C.ink2 }}><Boldness level={bold} height={10} color={C.ink2} />{style}</span>{rests && <span style={{ padding: '0 7px', borderRadius: 8, background: soft(C.gold, 18), color: C.gold, ...type(11, 16, 700) }}>the plan</span>}</span>
      <span style={{ display: 'block', marginTop: 1, ...type(13, 18), color: C.ink2 }}>{line}</span>
    </span>
    <span style={{ ...META, marginTop: 3, color: there ? C.gold : C.ink3 }}>{steps}</span>
  </button>
);

/** Every pattern the game looks for: the ones on this chart first, then the others with how far each one got. */
function Patterns({ patterns: { on, off, line }, playing, onPlay }) {
  const rows = (list) => list.map((row) => <PatternRow key={row.id} row={row} on={playing === row.id} onPlay={() => onPlay(row.id)} />);
  if (!on) return <><div style={type(15, 20, 700)}>Nobody has read this chart yet</div><div style={{ marginTop: 3, ...type(13, 18), color: C.ink2 }}>{line}</div></>;
  return (
    <>
      {on.length > 0 && <><div style={{ paddingBottom: 7 }}><Heading ink={C.gold} side="play any of them">On its chart today</Heading></div>{rows(on)}</>}
      {line && <div style={{ marginBottom: 12, ...type(14, 19) }}>{line}</div>}
      {off.length > 0 && <><div style={{ padding: on.length ? '14px 0 7px' : '0 0 7px' }}><Heading ink={C.ink2} side="how far each one got">Not on its chart today</Heading></div>{rows(off)}</>}
    </>
  );
}

/** A pattern in the candles' place. The player asked for it, so it starts by itself. */
function Replay({ picture, row: { name, style, bold, line }, symbol, company, calm, onBack }) {
  const head = (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0 9px' }}>
        <h3 style={{ margin: 0, ...type(18, 24, 700, -0.01) }}>{name}</h3><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, ...type(13, 18, 600), color: C.ink2 }}><Boldness level={bold} color={C.ink2} />{style}</span>
        <Link onPress={onBack} style={{ margin: '-13px -10px -13px auto' }}>Back to the chart</Link>
      </div>
      <div style={{ margin: '3px 0 12px', ...type(14, 20), color: C.ink2 }}>{line}</div>
    </>
  );
  return <div style={{ padding: '12px 14px 18px' }}><PatternPlay picture={picture} symbol={symbol} name={company} calm={calm} starts head={head} close="Back to the chart" onClose={onBack} /></div>;
}

export default function ChartView({ facts, page, calm = false, wide = false }) {
  const [card, setCard] = useState('patterns'), { levels, empty, note, checks, checkLine, found } = levelsModel(facts, page), patterns = patternsModel(facts, page), { symbol, planDay, start } = page, box = useRef(null);
  // which pattern plays, on which morning's chart: on the next morning there is another chart, so the candles come back
  const [asked, ask] = useState(null), playing = asked?.planDay === planDay && patterns.on ? [...patterns.on, ...patterns.off].find((row) => row.id === asked.id) : null, picture = playing && replayOf(facts, { symbol, pattern: playing.id, planDay, start });
  const back = () => { box.current.querySelector(`[data-pattern="${playing.id}"]`)?.focus({ preventScroll: true }); ask(null); };
  const low = useLowWindow(), tall = useMedia('(min-height: 960px)'), height = !wide ? HEIGHT : low ? LOW : tall ? TALL : HEIGHT;
  const tab = (id, name, line) => (
    <button type="button" onClick={() => setCard(id)} aria-pressed={card === id} style={{ height: 54, padding: 0, border: 0, borderBottom: `2.5px solid ${card === id ? C.teal : 'transparent'}`, background: 'transparent', color: card === id ? C.ink : C.ink2, cursor: 'pointer' }}>
      <span style={{ display: 'block', ...type(14, 18, 700) }}>{name}</span><span style={{ display: 'block', ...digits(11, 14, 500) }}>{line}</span>
    </button>
  );
  return (
    <div ref={box}>
      {picture ? <Replay key={`${playing.id}:${planDay}`} picture={picture} row={playing} symbol={symbol} company={page.name} calm={calm} onBack={back} /> : <div style={{ padding: '4px 0 0' }}><Candles facts={facts} page={page} height={height} /></div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', padding: '0 14px', borderTop: `1px solid ${C.line}`, borderBottom: `1px solid ${C.line}` }}>{tab('patterns', 'Patterns', patterns.found)}{tab('levels', 'Levels', note)}{tab('checks', 'Coach checks', found)}</div>
      <div style={{ padding: '12px 14px 18px' }}>
        <div style={{ padding: '13px 14px 14px', borderRadius: 12, background: C.card }}>
          {card === 'patterns' ? <Patterns patterns={patterns} playing={playing?.id} onPlay={(id) => ask({ id, planDay })} /> : card === 'levels' ? <Levels levels={levels} empty={empty} /> : <><Checks checks={checks} size={14} gap={9} /><div style={{ marginTop: 11, ...type(13, 18), color: C.ink2 }}>{checkLine}</div></>}
        </div>
      </div>
    </div>
  );
}
