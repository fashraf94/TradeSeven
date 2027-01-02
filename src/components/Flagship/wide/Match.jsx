// src/components/Flagship/wide/Match.jsx
//
// THE MATCH WITH ROOM: the chance beside the week by day, and every stock on a
// line of its own, its fuse in the middle with what it is on the way to under
// it. The rival's half is the same line turned around.

import React from 'react';
import { C, WAY, digits, figures, tint, type } from '../gameStyle';
import { ChanceBar, DayTable, Nobody, PlaceTag } from '../MatchTab';
import Fuse from '../parts/Fuse';
import { faceLabel, underFuse } from '../model/faceModel';
import { matchModel } from '../model/matchModel';
import { percent, signed, wayOf, whose } from '../words';

const UNDER = { banked: C.bank, out: C.out, bomb: C.gold, bust: C.out };
/** A line on a low window, on a usual one and on a tall one. */
const TALL = 'clamp(44px, 6.3vh, 62px)';

function Stock({ facts, face, as, on, onTap }) {
  const { symbol, mine, state, points, pct, grew } = face, idle = state === 'waiting', { is, text } = underFuse(facts, face), toward = mine ? 'right' : 'left';
  const name = (
    <span key="name" style={{ textAlign: mine ? 'left' : 'right' }}>
      <span style={{ display: 'block', ...type(20, 23, 800, -0.02) }}>{symbol}</span>
      {grew > 0 ? <span style={{ display: 'inline-block', height: 17, padding: '0 8px', borderRadius: 9, background: C.gold, color: C.onGold, ...type(13, 17, 800), animation: 'fg-fade .3s ease-out both' }}>+{grew}</span>
        : !idle && <span style={{ display: 'block', ...digits(13, 17, 500), color: WAY[wayOf(pct)] }}>{percent(pct)}</span>}
    </span>
  );
  const day = (
    <span key="day" style={{ minWidth: 0 }}>
      <Fuse face={face} height={20} bomb={17} spark={22} />
      <span style={{ display: 'block', marginTop: 2, ...type(12.5, 16), color: UNDER[is] || C.ink3, textAlign: toward, whiteSpace: 'nowrap' }}>{text}</span>
    </span>
  );
  const made = <span key="made" style={{ ...type(27, 30, 800, -0.03), ...figures, textAlign: toward, color: points < 0 ? C.down : C.ink }}>{idle ? '' : signed(points)}</span>;
  return (
    <button type="button" data-symbol={symbol} onClick={onTap} aria-pressed={on} aria-label={faceLabel(facts, face, as)}
      style={{ minWidth: 0, height: TALL, display: 'grid', gridTemplateColumns: mine ? '78px minmax(0, 1fr) 72px' : '72px minmax(0, 1fr) 78px', alignItems: 'center', gap: 14, padding: '0 16px', border: 0, borderRadius: 16, background: on ? tint('white', 9) : 'transparent', cursor: 'pointer' }}>
      {mine ? [name, day, made] : [made, day, name]}
    </button>
  );
}

export default function Match({ facts, tapped, onTap }) {
  const { days, rows } = matchModel(facts), { rival } = facts;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 'none', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 56, alignItems: 'center', padding: '14px 30px 0' }}><ChanceBar facts={facts} over /><DayTable days={days} rival={rival} size={14} line={20} head={19} /></div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', padding: '6px 14px 10px' }}>
        {rows.map(({ place, name, times, mine, theirs }) => (
          <div key={place} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 60px minmax(0, 1fr)', alignItems: 'center' }}>
            <Stock facts={facts} face={mine} as={`your ${name}`} on={tapped?.symbol === mine.symbol} onTap={() => onTap(mine.symbol, 'mine')} />
            <span style={{ display: 'flex', justifyContent: 'center' }}><PlaceTag name={name} times={times} large /></span>
            {theirs ? <Stock facts={facts} face={theirs} as={`${whose(rival.manager)} ${name}`} on={tapped?.symbol === theirs.symbol} onTap={() => onTap(theirs.symbol, 'rival')} /> : <Nobody size={14.5} pad={16} />}
          </div>
        ))}
      </div>
    </div>
  );
}
