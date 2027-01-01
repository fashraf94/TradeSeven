// src/components/Flagship/wide/Stage.jsx
//
// THE TOP OF THE WEEK ON A WIDE SCREEN: the group, the four tabs and the clock
// on one line over the match. It is large on Match and one line under the other
// tabs and under a stock's page.

import React from 'react';
import { ChevronsRightLeft, Trophy, ZoomIn } from 'lucide-react';
import { GROUP } from '../../../flagship/rules.js';
import { C, LAYER, glide, tint, type } from '../gameStyle';
import { Clock, Corners, Ground, Score, Side } from '../Stage';
import { stageModel } from '../model/stageModel';
import { useLowWindow } from '../parts/useMedia';
import { TABS } from '../uiState';

/** Where everything stands, in px: on Match, on Match in a low window, and everywhere else. */
const LARGE = { height: 252, mine: [225, '22%', 32], theirs: [185, '22%', 50], name: [18, 22], score: [81, 74], inset: 30, bottom: 13 };
const LOW = { height: 204, mine: [178, '23%', 30], theirs: [146, '23%', 46], name: [17, 21], score: [62, 58], inset: 30, bottom: 11 };
const SMALL = { height: 124, mine: [84, 18, 46], theirs: [72, 22, 49], name: [18, 22], score: [36, 38], inset: 108, bottom: 14 };
const TOP_ROW = 72;

/** Seven places in three rows, as the lineup stands. */
const Seven = ({ size }) => <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" style={{ flex: 'none', width: size, height: size }}>{[[8, 5.5, 2.5], [16, 5.5, 2.5], [8, 12, 2.2], [16, 12, 2.2], [5, 18.5, 1.9], [12, 18.5, 1.9], [19, 18.5, 1.9]].map(([cx, cy, r]) => <circle key={`${cx} ${cy}`} cx={cx} cy={cy} r={r} />)}</svg>;
const ICONS = { match: ChevronsRightLeft, lineup: Seven, free: ZoomIn, group: Trophy };

/** @param {boolean} icons whether there is room for them */
function Tabs({ tab, icons, onGo }) {
  return (
    <nav aria-label="Your game" style={{ display: 'flex', gap: 2, padding: 4, borderRadius: 19, background: tint('bg-dashboard', 94) }}>
      {TABS.map(({ id, label }) => {
        const on = id === tab, Icon = ICONS[id];
        return (
          <button key={id} type="button" onClick={() => onGo(id)} aria-current={on ? 'page' : undefined} style={{ display: 'flex', alignItems: 'center', gap: 9, height: 44, padding: icons ? '0 15px 0 14px' : '0 13px', border: 0, borderRadius: 15, background: on ? tint('white', 14) : 'transparent', color: on ? C.ink : C.ink2, cursor: 'pointer' }}>
            {icons && <Icon aria-hidden="true" size={20} strokeWidth={2.2} style={{ flex: 'none' }} />}<span style={{ ...type(14.5, 18, 700), whiteSpace: 'nowrap' }}>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

/**
 * @param {Object} o
 * @param {boolean} [o.folded] one line on Match too: a stock's page is open under it
 * @param {boolean} o.roomy room for the group's name and the tabs' icons
 */
export default function Stage({ facts, tab, folded = false, roomy, calm, hint, onGo, onClock }) {
  const low = useLowWindow(), full = low ? LOW : LARGE, large = tab === 'match' && !folded, at = large ? full : SMALL, { mine, theirs, result, mineShape, seamShape, clock } = stageModel(facts, large, 'wide');
  const { me, rival, coach, group } = facts, face = <Clock clock={clock} onTap={onClock} height={46} size={15} />;
  return (
    <header style={{ position: 'relative', zIndex: LAYER.stage, flex: 'none', height: at.height, transition: glide('height', 0.42) }}>
      <Ground mineShape={mineShape} seamShape={seamShape} />
      <Side side="right" place={at.theirs} drawn={full.theirs[0]} coach={rival.coach} owner="rival" calm={calm} />
      <Side side="left" place={at.mine} drawn={full.mine[0]} coach={coach.id} calm={calm} />
      <Corners shown={large} />
      <Score side="left" name={me.name} value={mine} at={at} ink={C.mineInk} large={large} />
      <Score side="right" name={rival.name} value={theirs} at={at} ink={C.theirsInk} large={large} />
      {!large && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 16, display: 'flex', justifyContent: 'center', animation: 'fg-fade .4s .15s both', pointerEvents: 'none' }}><span style={{ height: 34, padding: '0 16px', borderRadius: 17, background: tint('bg-dashboard', 94), ...type(15, 34, 700), whiteSpace: 'nowrap' }}>{result}</span></div>}
      <div style={{ position: 'absolute', inset: '0 0 auto', height: TOP_ROW, display: 'grid', gridTemplateColumns: roomy ? 'minmax(0, 1fr) auto minmax(0, 1fr)' : 'auto minmax(0, 1fr)', alignItems: 'center', padding: roomy ? '0 20px 0 30px' : '0 14px' }}>
        {roomy && <div style={{ minWidth: 0, whiteSpace: 'nowrap' }}><div style={type(17, 21, 700)}>{group.name}</div><div style={{ ...type(13.5, 17), color: C.mineInk }}>Week {group.week} of {GROUP.weeks}</div></div>}
        <Tabs tab={tab} icons={roomy} onGo={onGo} />
        <div style={{ position: 'relative', justifySelf: 'end' }}>
          {onClock ? <button type="button" onClick={onClock} aria-label={`${clock.text}. ${clock.label}`} style={{ display: 'block', height: 46, padding: 0, border: 0, borderRadius: 23, background: 'transparent', cursor: 'pointer' }}>{face}</button> : face}
          {hint && (
            <div style={{ position: 'absolute', zIndex: 2, right: 6, top: 58, padding: '10px 15px', borderRadius: 13, background: C.ink, color: C.onInk, ...type(14, 18, 600), whiteSpace: 'nowrap', boxShadow: `0 10px 30px ${C.drop}`, animation: 'fg-nudge 1.8s ease-in-out infinite', pointerEvents: 'none' }}>
              <span aria-hidden="true" style={{ position: 'absolute', right: 30, top: -5, width: 12, height: 12, background: C.ink, transform: 'rotate(45deg)', borderRadius: 2 }} />
              Click the clock to play the day
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
