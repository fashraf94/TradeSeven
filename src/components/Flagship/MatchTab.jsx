// src/components/Flagship/MatchTab.jsx
//
// THE MATCH, place against place: the player's seven on the left, the rival's
// on the right, and each stock's day as a fuse that burns toward the middle.

import React from 'react';
import { C, MONO, ONE_LINE, WAY, digits, figures, glide, tint, type } from './gameStyle';
import Fuse from './parts/Fuse';
import { faceLabel } from './model/faceModel';
import { matchModel } from './model/matchModel';
import { resultOf, stageModel } from './model/stageModel';
import { signed, wayOf, whose } from './words';

/** The chance to win the week as one bar between the two: the words on its two ends, or over them where there is room. */
export function ChanceBar({ facts, over = false, style }) {
  const { share, theirShare } = stageModel(facts, true), tall = over ? 10 : 6, left = <span style={{ color: C.teal }}>{resultOf(facts)}</span>, right = <span style={{ color: C.rival }}>{theirShare}</span>;
  const bar = (
    <span aria-hidden="true" style={{ flex: over ? 'none' : 1, height: tall, borderRadius: tall / 2, background: C.theirsBar, overflow: 'hidden' }}>
      <span style={{ display: 'block', width: `${share}%`, height: tall, background: C.teal, transition: glide('width', 0.6) }} />
    </span>
  );
  if (over) return <div style={{ display: 'flex', flexDirection: 'column', gap: 8, ...type(17, 22, 700), ...style }}><span style={{ display: 'flex', justifyContent: 'space-between' }}>{left}{right}</span>{bar}</div>;
  return <div style={{ display: 'flex', alignItems: 'center', gap: 10, ...type(13, 17, 700), ...style }}>{left}{bar}{right}</div>;
}

/** The week by day, both sides. Today's column is lit, and a computer team's longer name gets a wider column. */
export function DayTable({ days, rival, size = 12.5, line = 18, head = 17 }) {
  const names = rival.manager.length > 8 ? 28 : 20;
  const lit = (d, radius) => ({ padding: 0, color: d.today ? C.ink : C.ink3, background: d.today ? tint('white', 7) : 'transparent', borderRadius: radius });
  const side = (name, key, ink, radius) => (
    <tr>
      <th scope="row" style={{ padding: 0, textAlign: 'left', color: ink, fontFamily: 'inherit', ...type(size, line, 600), ...ONE_LINE }}>{name}</th>
      {days.map((d) => <td key={d.name} style={{ ...lit(d, radius), fontFamily: MONO, fontWeight: 700 }}>{d[key]}</td>)}
    </tr>
  );
  return (
    <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, tableLayout: 'fixed', ...type(size, line, 700), textAlign: 'center' }}>
      <thead>
        <tr style={type(11.5, head)}>
          <th scope="col" style={{ width: `${names}%`, padding: 0, fontWeight: 600, color: C.ink3, textAlign: 'left' }}>By day</th>
          {days.map((d) => <th key={d.name} scope="col" style={{ width: `${(100 - names) / 5}%`, fontWeight: 600, ...lit(d, '8px 8px 0 0') }}>{d.name}</th>)}
        </tr>
      </thead>
      <tbody>{side('You', 'mine', C.teal, 0)}{side(rival.manager, 'theirs', C.rival, '0 0 8px 8px')}</tbody>
    </table>
  );
}

/** One stock of a side: its name, its move, its points and its fuse. The rival's reads from the middle out. Where a long symbol and its points fill the line, the move falls out of sight under it. */
function Stock({ facts, face, as, on, onTap }) {
  const { symbol, mine, state, points, pct, word, grew } = face, idle = state === 'waiting', turn = mine ? 'row' : 'row-reverse';
  return (
    <button type="button" data-symbol={symbol} onClick={onTap} aria-pressed={on} aria-label={faceLabel(facts, face, as)}
      style={{ minWidth: 0, height: 48, padding: '3px 8px 0', border: 0, borderRadius: 12, background: on ? tint('white', 9) : 'transparent', cursor: 'pointer' }}>
      <span style={{ display: 'flex', flexDirection: turn, alignItems: 'baseline', gap: 6, height: 22 }}>
        <span style={{ flex: 1, minWidth: 0, height: 22, display: 'flex', flexDirection: turn, flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6, overflow: 'hidden' }}>
          <span style={type(16, 22, 700)}>{symbol}</span>
          {grew > 0
            ? <span style={{ height: 18, padding: '0 6px', borderRadius: 9, background: C.gold, color: C.onGold, ...type(12, 18, 800), animation: 'fg-fade .3s ease-out both' }}>+{grew}</span>
            : <span style={{ ...digits(11.5, 22, 500), color: WAY[wayOf(pct)], whiteSpace: 'nowrap' }}>{word}</span>}
        </span>
        <span style={{ ...type(18, 22, 800, -0.02), ...figures, color: points < 0 ? C.down : C.ink }}>{idle ? '' : signed(points)}</span>
      </span>
      <Fuse face={face} />
    </button>
  );
}

const PLACE_INK = { Star: [C.gold, tint('gold', 50)], Core: [C.ink2, tint('white', 28)], Support: [C.ink3, tint('white', 16)] };
/** What a place multiplies, in a small frame: gold for a Star. */
export const PlaceTag = ({ name, times, large = false }) => (
  <span style={{ width: large ? 48 : 38, height: large ? 27 : 22, borderRadius: large ? 10 : 8, border: `1.5px solid ${PLACE_INK[name][1]}`, color: PLACE_INK[name][0], ...type(large ? 14 : 11.5, large ? 24 : 19, 800), textAlign: 'center' }}>{times}</span>
);

/** A place of the rival's that nobody fills. */
export const Nobody = ({ size = 12.5, pad = 8 }) => <span style={{ padding: `0 ${pad}px`, textAlign: 'right', ...type(size, 17), color: C.ink3 }}>Nobody here</span>;

export default function MatchTab({ facts, tapped, onTap }) {
  const { days, rows } = matchModel(facts), { rival } = facts;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <ChanceBar facts={facts} style={{ flex: 'none', padding: '12px 18px 0' }} />
      <div style={{ flex: 'none', padding: '9px 16px 0' }}><DayTable days={days} rival={rival} /></div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', marginTop: 4, padding: '0 8px' }}>
        {rows.map(({ place, name, times, mine, theirs }) => (
          <div key={place} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 40px minmax(0, 1fr)', alignItems: 'center', justifyItems: 'stretch', minHeight: 48 }}>
            <Stock facts={facts} face={mine} as={`your ${name}`} on={tapped?.symbol === mine.symbol} onTap={() => onTap(mine.symbol, 'mine')} />
            <span style={{ display: 'flex', justifyContent: 'center' }}><PlaceTag name={name} times={times} /></span>
            {theirs ? <Stock facts={facts} face={theirs} as={`${whose(rival.manager)} ${name}`} on={tapped?.symbol === theirs.symbol} onTap={() => onTap(theirs.symbol, 'rival')} /> : <Nobody />}
          </div>
        ))}
      </div>
    </div>
  );
}
