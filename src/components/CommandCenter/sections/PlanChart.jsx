// src/components/CommandCenter/sections/PlanChart.jsx
//
// The plan page — ONE STOCK'S CHART, drawn by hand (the go of 23 Dec 2026, answer 6). hub/planChartModel.js gives the places and this file
// draws them; every number a player reads on it is a `text` of the answer's, as it was sent. The default export is the plan's own chart, at
// rest and in the play; `LevelsChart` is the Technical tab's.
//   - At rest: the closes, the stop and the target ahead of the last day, the 50-day average, and the plan's own line or dated mark.
//   - In the play (`frame`): only the days that are on, as candles with their volume; the lit step's ring on its own day, and what that step
//     adds when this screen knows it. The stop and the target come with the step that sets them.
//   - In the Technical tab: every candle, the groups of levels that are switched on, and the ring of the one step the player picked.
//   - The shapes are an SVG stretched to the width it has; the words, rings and tags stand over it, so nothing is measured and no letter is
//     stretched. A screen reader is given one sentence for the whole; the steps beside it say the rest.
// No effect, timer, listener or observer.

import React, { memo } from 'react';
import { ONBOARDING_GUIDE_ENABLED } from '../../../config/onboardingGuideFlags';
import { cssVar } from '../../../theme/cssTokens';
import { formatHubMarketDate } from '../hub/activityDates';
import { chartDay } from '../hub/guideExamples';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR_2, MONO, tint } from '../hub/hubStyle';
import { WIDE, besideOf, drawnFor, lineOf, markOf, tagsOf } from '../hub/planChartModel';

/** The days on every picture's chart, for its one sentence. A test holds it to each example. */
export const CHART_DAYS = 60;

/** The see-through colour that goes with a level's own. */
const SOFT = /* @__PURE__ */ Object.freeze({ pos: 'emerald', neg: 'red', gold: 'gold', ink2: 'ink-2' });

const across = (x) => `${(x / WIDE) * 100}%`;
const monthOf = (date) => formatHubMarketDate(date).split(' ')[1];
const fillsPlace = { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', overflow: 'visible' };

function Stroke({ d, color, width = 1.5, dash }) {
  return <path d={d} fill="none" strokeWidth={width} strokeDasharray={dash} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ stroke: color }} />;
}

/** The first `shown` candles and their volume. */
export const Candles = /* @__PURE__ */ memo(function Candles({ chart, shown }) {
  const half = chart.body / 2;
  return chart.candles.slice(0, shown).map((candle) => (
    <g key={candle.x} data-hub-plan-candle={candle.tone}>
      <rect x={candle.x - half} width={chart.body} y={candle.volume.top} height={candle.volume.tall} style={{ fill: tint('scrim', 0.16) }} />
      <Stroke d={`M${candle.x} ${candle.high}L${candle.x} ${candle.low}`} color={C[candle.tone]} width={1.2} />
      <rect x={candle.x - half} width={chart.body} y={candle.top} height={candle.tall} style={{ fill: C[candle.tone] }} />
    </g>
  ));
});

/** The first day of each month: a faint line up the chart, and its name at the foot. */
const monthLines = (chart) => chart.months.map((month) => <Stroke key={month.at} d={`M${month.x} ${chart.top}L${month.x} ${chart.foot}`} color={tint('scrim', 0.06)} width={1} />);
const monthNames = (chart, days) => chart.months.map((month) => <span key={month.at} style={{ position: 'absolute', left: across(month.x), bottom: 0, paddingLeft: 4, fontFamily: MONO, fontSize: 11, lineHeight: 1.4, color: C.ink2 }}>{monthOf(days[month.at].date)}</span>);

/** The bracket under the days a step is about. */
const Span = ({ span }) => <Stroke d={`M${span.from} ${span.y - 8}L${span.from} ${span.y}L${span.to} ${span.y}L${span.to} ${span.y - 8}`} color={C.gold} width={2} />;

/** The price that would prove the plan wrong: its line, and its words on the side it is on. */
const WrongLine = ({ at }) => <Stroke d={`M0 ${at}L${WIDE} ${at}`} color={C.neg} width={1.6} dash="7 6" />;
const WrongWords = ({ at, plan }) => {
  const rises = plan?.wrongIf?.direction === 'rises';
  return <Word data-hub-plan-wrong={rises ? 'rises' : 'falls'} style={{ left: 0, top: rises ? at - 22 : at + 5, color: C.ink }}>{rises ? PLANS.chart.above : PLANS.chart.below}</Word>;
};

/** Words standing on the chart, on the card's own colour so a line behind them stays behind. */
function Word({ children, style, ...rest }) {
  return <span {...rest} style={{ position: 'absolute', padding: '1px 5px', borderRadius: 5, background: C.surface, fontSize: 11.5, lineHeight: 1.35, whiteSpace: 'nowrap', color: C.ink2, ...style }}>{children}</span>;
}

/** The stop and the target ahead of the last day: a box between the two, or the one there is as a line alone. */
function Levels({ chart }) {
  const { close, stop, target } = chart;
  const side = (level, token) => (level === null ? null : (
    <div data-hub-plan-level={token === 'pos' ? 'target' : 'stop'} style={{
      position: 'absolute', left: across(close.x), right: 0, top: Math.min(level, close.y), height: Math.abs(level - close.y),
      [level < close.y ? 'borderTop' : 'borderBottom']: `2px solid ${cssVar(token)}`,
      background: stop !== null && target !== null ? `linear-gradient(${level < close.y ? 'to top' : 'to bottom'}, ${tint(SOFT[token], 0.05)}, ${tint(SOFT[token], 0.32)})` : undefined,
    }} />
  ));
  return <>{side(target, 'pos')}{side(stop, 'neg')}</>;
}

/** A step's ring on its candle, and its number over it. Full only when the step holds. */
function Mark({ mark, number, phone }) {
  const [wide, size] = phone ? [12, 22] : [20, 28];
  const edge = mark.tone === 'neg' ? C.neg : mark.full ? C.gold : C.ink2;
  return (
    <div data-hub-plan-mark={number} data-hub-plan-mark-at={mark.at} data-hub-plan-mark-tone={mark.tone}>
      <span style={{ position: 'absolute', left: across(mark.x), top: mark.top, width: wide, height: mark.tall, marginLeft: -wide / 2, borderRadius: 7, border: `2px ${mark.full ? 'solid' : 'dashed'} ${edge}` }} />
      <span style={{
        position: 'absolute', left: across(mark.x), top: mark.badge - size / 2, width: size, height: size, marginLeft: -size / 2, borderRadius: '50%',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: phone ? 12 : 14, fontWeight: 700, lineHeight: 1,
        border: `2px ${mark.full ? 'solid' : 'dashed'} ${edge}`, background: mark.full ? C.gold : C.surface, color: mark.full ? C.bg : C.ink, boxShadow: `0 0 0 4px ${tint(SOFT[mark.tone], 0.2)}`,
      }}>{number}</span>
    </div>
  );
}

/**
 * The tags beside the chart: a level's name and its own `text`, one over the other where the column has no room for both on a line. One that is
 * `off` is not drawn and keeps its place, so none of the others moves as it comes or goes.
 */
function Tags({ chart, tags, phone }) {
  const placed = tagsOf(chart, tags).filter((tag) => !tag.off);
  return (
    <>
      <svg viewBox={`0 0 10 ${chart.height}`} style={{ position: 'absolute', top: 0, right: chart.gutter - 10, width: 10, height: chart.height, overflow: 'visible' }}>
        {placed.map((tag) => <Stroke key={tag.key} d={`M0 ${tag.y}L9 ${tag.top + tag.tall / 2}`} color={tag.color} width={1.2} />)}
      </svg>
      {placed.map((tag) => (
        <span key={tag.key} data-hub-plan-tag={tag.key} style={{
          position: 'absolute', right: 0, top: tag.top, width: chart.gutter - 10, height: tag.tall, borderRadius: 6, borderLeft: `3px solid ${tag.color}`, background: C.raised,
          display: 'flex', ...(tag.two ? { flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center', lineHeight: 1.2 } : { alignItems: 'center', justifyContent: 'space-between', gap: 4 }),
          padding: phone ? '0 5px' : '0 8px', whiteSpace: 'nowrap', fontSize: phone ? 10.5 : 12, color: C.ink2,
        }}>
          {tag.name ? <span>{tag.name}</span> : null}
          {tag.text ? <span style={{ fontFamily: MONO, fontSize: phone ? 10.5 : 11.5, fontWeight: 600, color: C.ink }}>{tag.text}</span> : null}
        </span>
      ))}
    </>
  );
}

/**
 * @param {object} p.chart   chartOf(picture, …), the same object while the picture and the layout are the same
 * @param {object} [p.frame] the play's moment (frameAt); none at rest
 */
export default function PlanChart({ picture, chart, name, phone, frame = null }) {
  const { candles: { days }, levels, latest, plan } = picture;
  const lit = frame && frame.lit >= 0 ? picture.steps[frame.lit] : null;
  const shown = frame ? frame.shown : days.length;
  // A step the server did not judge has its ring, when it has a day, and nothing more.
  const adds = lit && lit.holds !== null ? drawnFor(lit.check) : {};
  const mark = lit ? markOf(chart, days, lit) : null;
  const whole = shown === days.length;
  // The dated line: the day the lit step is about, or the last day that has come on.
  const head = mark ? mark.at : shown - 1;
  // At rest they are always on; in the play they come with the step that sets them, and stay to the end.
  const levelsOn = !frame || adds.levels === true || frame.ended;
  const text = (key) => levels?.[key]?.text;
  const now = (key) => ({ text: latest?.[key]?.text, two: phone });
  const tags = [
    { key: 'target', off: !levelsOn, y: chart.target, color: C.pos, name: PLANS.chart.target, text: text('target') },
    { key: 'close', off: !whole, y: chart.close.y, color: C.ink, name: PLANS.chart.lastClose, ...now('close') },
    !frame && { key: 'sma50', y: chart.sma50[chart.sma50.length - 1]?.[1] ?? null, color: C.gold, name: PLANS.chart.average(50), ...now('sma50') },
    { key: 'stop', off: !levelsOn, y: chart.stop, color: C.neg, name: PLANS.chart.stop, text: text('stop') },
    { key: 'wrong', y: chart.wrong, color: C.neg, text: plan?.wrongIf?.text },
  ].filter(Boolean);
  return (
    <div role="img" aria-label={PLANS.chart.label(name, CHART_DAYS, ONBOARDING_GUIDE_ENABLED ? chartDay(days[days.length - 1].date) : formatHubMarketDate(days[days.length - 1].date))} data-hub-plan-price-chart={frame ? 'play' : 'rest'} data-hub-plan-shown={shown} style={{ position: 'relative', height: chart.height, minWidth: 0, userSelect: 'none' }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: chart.gutter }}>
        {levelsOn ? <Levels chart={chart} /> : null}
        <svg viewBox={`0 0 ${WIDE} ${chart.height}`} preserveAspectRatio="none" style={fillsPlace}>
          {monthLines(chart)}
          {frame ? (
            <>
              <Candles chart={chart} shown={shown} />
              {adds.beside && chart.span ? <Span span={chart.span} /> : null}
              <Stroke d={lineOf(chart.sma20, shown)} color={cssVar('teal-2')} width={adds.sma20 ? 3.4 : 1.4} />
              <Stroke d={lineOf(chart.sma50, shown)} color={C.gold} width={adds.sma50 ? 3.4 : 1.4} />
              {adds.levels && chart.peak ? <Stroke d={`M${chart.peak.x} ${chart.peak.y}L${chart.close.x} ${chart.target}`} color={C.pos} width={1.8} dash="6 5" /> : null}
            </>
          ) : (
            <>
              <Stroke d={lineOf(chart.sma50)} color={C.gold} width={2} dash="1 5" />
              <Stroke d={lineOf(chart.closes)} color={C.ink} width={2.2} />
              {chart.wrong !== null ? <WrongLine at={chart.wrong} /> : null}
              {chart.due !== null ? <Stroke d={`M${chart.due} ${chart.top}L${chart.due} ${chart.foot}`} color={C.neg} width={1.6} dash="7 6" /> : null}
            </>
          )}
        </svg>
        {monthNames(chart, days)}
        {frame ? null : <span data-hub-plan-dot="" style={{ position: 'absolute', left: across(chart.close.x), top: chart.close.y - 5, width: 10, height: 10, marginLeft: -5, borderRadius: '50%', background: C.ink, boxShadow: `0 0 0 5px ${tint('scrim', 0.12)}` }} />}
        {chart.wrong !== null ? <WrongWords at={chart.wrong} plan={plan} /> : null}
        {chart.due !== null ? <Word data-hub-plan-due="" style={{ right: 0, top: chart.top - 26, color: C.ink, border: `1px solid ${tint('red', 0.5)}` }}>{formatHubMarketDate(plan.wrongIfDate.date)}</Word> : null}
        {frame && !frame.ended && shown > 0 ? (
          <>
            <span style={{ position: 'absolute', left: across(chart.candles[head].x), top: chart.top - 6, height: chart.foot - chart.top + 6, borderLeft: `1px solid ${HAIR_2}` }} />
            <Word data-hub-plan-head="" style={{ left: across(chart.candles[head].x), top: 0, transform: `translateX(${head >= days.length / 4 ? '-88%' : '-12%'})`, fontFamily: MONO, fontSize: 11, color: C.ink, background: C.raised, border: `1px solid ${HAIR_2}` }}>{ONBOARDING_GUIDE_ENABLED ? chartDay(days[head].date) : formatHubMarketDate(days[head].date)}</Word>
          </>
        ) : null}
        {adds.levels && chart.peak ? (
          <>
            <span data-hub-plan-peak="" style={{ position: 'absolute', left: across(chart.peak.x), top: chart.peak.y - 4, width: 8, height: 8, marginLeft: -4, borderRadius: '50%', background: C.pos }} />
            {/* Over its own line, where no candle of those sessions stands: nothing of the chart is under the word. The phone has no room for it. */}
            {phone ? null : <Word data-hub-plan-peak-name="" style={{ left: across(chart.peak.x), top: chart.peak.y - 24, background: 'none', transform: chart.close.x - chart.peak.x > 14 * chart.step ? undefined : 'translateX(-100%)' }}>{PLANS.chart.high(20)}</Word>}
          </>
        ) : null}
        {mark ? <Mark mark={mark} number={lit.number} phone={phone} /> : null}
      </div>
      <Tags chart={chart} tags={tags} phone={phone} />
    </div>
  );
}

/**
 * The Technical tab's chart. Nothing on it moves: a group that is switched off leaves its place as it was.
 * @param {object} p.chart   chartOf(picture, { technical: true, … })
 * @param {object} p.on      `{ levels, averages, reach }`: which groups are switched on
 * @param {object} [p.step]  the step whose ring is on the chart
 */
export function LevelsChart({ picture, chart, name, phone, on, step = null }) {
  const { candles: { days }, levels, latest, plan } = picture;
  // As in the play: a step the server did not judge has its ring and nothing more.
  const adds = step && step.holds !== null ? drawnFor(step.check) : {};
  const mark = step ? markOf(chart, days, step) : null;
  const violet = cssVar('purple');
  const end = (points) => points[points.length - 1]?.[1] ?? null;
  const tag = (key, shown, y, color, words, from) => ({ key, off: !shown, y, color, name: words, text: from?.text, two: phone });
  const tags = [
    tag('target', on.levels, chart.target, C.pos, PLANS.chart.target, levels.target),
    tag('stop', on.levels, chart.stop, C.neg, PLANS.chart.stop, levels.stop),
    tag('close', true, chart.close.y, C.ink, PLANS.chart.lastClose, latest.close),
    tag('sma20', on.averages, end(chart.sma20), cssVar('teal-2'), PLANS.chart.average(20), latest.sma20),
    tag('sma50', on.averages, end(chart.sma50), C.gold, PLANS.chart.average(50), latest.sma50),
    tag('high20', on.reach, chart.high20?.y ?? null, violet, PLANS.chart.high(20), levels.high20),
    tag('low20', on.reach, chart.low20?.y ?? null, violet, PLANS.chart.low(20), levels.low20),
    { key: 'wrong', y: chart.wrong, color: C.neg, text: plan?.wrongIf?.text },
  ];
  return (
    <div role="img" aria-label={PLANS.chart.label(name, CHART_DAYS, formatHubMarketDate(days[days.length - 1].date))} data-hub-plan-levels-chart="" style={{ position: 'relative', height: chart.height, minWidth: 0, userSelect: 'none' }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: chart.gutter }}>
        {on.levels ? <Levels chart={chart} /> : null}
        <svg viewBox={`0 0 ${WIDE} ${chart.height}`} preserveAspectRatio="none" style={fillsPlace}>
          {monthLines(chart)}
          <Candles chart={chart} shown={days.length} />
          {adds.beside && chart.span ? <Span span={chart.span} /> : null}
          {on.averages ? (
            <>
              <Stroke d={lineOf(chart.sma20)} color={cssVar('teal-2')} width={adds.sma20 ? 3.4 : 1.6} />
              <Stroke d={lineOf(chart.sma50)} color={C.gold} width={adds.sma50 ? 3.4 : 2} />
            </>
          ) : null}
          {on.reach ? ['high20', 'low20'].map((one) => (chart[one] ? <Stroke key={one} d={`M${chart[one].x} ${chart[one].y}L${WIDE} ${chart[one].y}`} color={violet} width={1.6} dash="6 5" /> : null)) : null}
          {chart.wrong !== null ? <WrongLine at={chart.wrong} /> : null}
        </svg>
        {monthNames(chart, days)}
        {chart.wrong !== null ? <WrongWords at={chart.wrong} plan={plan} /> : null}
        {mark ? <Mark mark={mark} number={step.number} phone={phone} /> : null}
      </div>
      <Tags chart={chart} tags={tags} phone={phone} />
    </div>
  );
}

/**
 * The two averages' names while the pattern plays: their ends move, so they are named under the chart. Their prices are the last day's, so
 * they are there from the moment it is on (`whole`), and their places are kept until then.
 */
export function AverageNames({ picture, whole }) {
  const name = (days, color) => (
    <span key={days} style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
      <span aria-hidden="true" style={{ width: 16, height: 3, borderRadius: 2, background: color }} />{PLANS.chart.average(days)}
      <span data-hub-plan-average={days} style={{ fontFamily: MONO, fontWeight: 600, color: C.ink, visibility: whole ? undefined : 'hidden' }}>{picture.latest?.[`sma${days}`]?.text}</span>
    </span>
  );
  return <p data-hub-plan-averages="" style={{ margin: 0, display: 'flex', flexWrap: 'wrap', gap: '3px 16px', fontSize: 12.5, lineHeight: 1.45, color: C.ink2 }}>{name(20, cssVar('teal-2'))}{name(50, C.gold)}</p>;
}

/** The stock beside its sector fund, small, under the step that is about the two. The step's sentence says it to a screen reader. */
export function BesideFund({ picture, symbol }) {
  const beside = besideOf(picture);
  if (beside === null) return null;
  const word = { position: 'absolute', right: 0, transform: 'translateY(-50%)', fontFamily: MONO, fontSize: 11, lineHeight: 1.2 };
  return (
    <span data-hub-plan-beside="" aria-hidden="true" style={{ display: 'block', position: 'relative', height: beside.height, marginTop: 7, paddingRight: 52 }}>
      <svg viewBox={`0 0 ${WIDE} ${beside.height}`} preserveAspectRatio="none" style={{ display: 'block', width: '100%', height: beside.height, overflow: 'visible' }}>
        <Stroke d={`M0 ${beside.start}L${WIDE} ${beside.start}`} color={HAIR_2} width={1} dash="2 4" />
        <Stroke d={beside.fund} color={C.ink3} width={1.8} />
        <Stroke d={beside.stock} color={C.ink} width={2} />
      </svg>
      <span style={{ ...word, top: beside.names.stock, color: C.ink }}>{symbol}</span>
      <span style={{ ...word, top: beside.names.fund, color: C.ink2 }}>{picture.fund.symbol}</span>
    </span>
  );
}
