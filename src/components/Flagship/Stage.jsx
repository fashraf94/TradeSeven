// src/components/Flagship/Stage.jsx
//
// THE TOP OF EVERY TAB: the game's four tabs, then the match itself, the
// player's agents on the left and the rival's on the right. It is large on
// Match and folds to one line on the other tabs, so the score never leaves the
// screen.

import React from 'react';
import { FastForward, Pause, RotateCcw } from 'lucide-react';
import { C, DIGITS_TIGHT, LAYER, ONE_LINE, digits, glide, tint, type } from './gameStyle';
import { Figure } from './parts/Figure';
import { useNarrowScreen } from './parts/useMedia';
import { TABS } from './uiState';
import { clockHelp, stageModel } from './model/stageModel';

const TAB_ROW = 46;
/** How long the stage takes to fold, in seconds. */
const MOVE = 0.42;
/** Where everything stands on the large stage and on the small one, in px. On the small one a long score is set smaller, or it runs into the clock: its third number says how many characters have room. The narrowest phones have none for the two figures as well. */
const LARGE = { height: 176, radius: 24, mine: [128, 68, 47], theirs: [92, 88, 84], score: [43, 40], inset: 18, bottom: 8 };
const SMALL = { height: 106, radius: 20, mine: [54, 4, 49], theirs: [47, 9, 53], score: [27, 30, 3.4], inset: 62, bottom: 15 };
const NARROW = { ...SMALL, score: [27, 30, 5], inset: 18 };

/** The game's sections: the same row, height and lit line as the app's own phone tabs. */
export function Tabs({ tab, onGo }) {
  return (
    <nav aria-label="Your game" style={{ position: 'absolute', inset: '0 0 auto', height: TAB_ROW, display: 'grid', gridTemplateColumns: 'minmax(0, 82px) minmax(0, 88px) minmax(84px, 1fr) minmax(0, 82px)', padding: '0 8px', background: C.ground, borderBottom: `1px solid ${tint('white', 9)}` }}>
      {TABS.map(({ id, label }) => {
        const on = id === tab;
        return (
          <button key={id} type="button" onClick={() => onGo(id)} aria-current={on ? 'page' : undefined}
            style={{ position: 'relative', height: TAB_ROW, padding: 0, border: 0, background: 'transparent', color: on ? C.ink : C.ink2, cursor: 'pointer' }}>
            <span style={{ ...type(14, TAB_ROW, 700, -0.01), whiteSpace: 'nowrap' }}>{label}</span>
            <span aria-hidden="true" style={{ position: 'absolute', left: 10, right: 10, bottom: 0, height: 3, borderRadius: 2, background: on ? C.teal : 'transparent', transition: glide('background', 0.2) }} />
          </button>
        );
      })}
    </nav>
  );
}

/** The day and the time. In a week against the computer it is also the way to play it. */
export function Clock({ clock, onTap, height = 34, size = 13 }) {
  const { phase, icon } = clock, waiting = phase === 'check', live = phase === 'open' && !clock.paused;
  const ground = waiting ? C.gold : live ? tint('bg-dashboard', 78) : C.ink, ink = waiting ? C.onGold : live ? C.ink : C.onInk;
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 7, height, padding: `0 ${height / 2 - 4}px`, borderRadius: height / 2, background: ground, color: ink, ...digits(size, height), whiteSpace: 'nowrap', transition: glide('background', 0.3) }}>
      {live && <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: C.teal, animation: 'fg-live 1.2s ease-in-out infinite' }} />}
      <span>{clock.text}</span>
      {icon === 'play' && onTap && <FastForward aria-hidden="true" size={15} fill="currentColor" strokeWidth={1.5} />}
      {icon === 'pause' && onTap && <Pause aria-hidden="true" size={14} fill="currentColor" strokeWidth={1.5} />}
      {icon === 'again' && onTap && <RotateCcw aria-hidden="true" size={15} strokeWidth={3} />}
    </span>
  );
}

/** The clock where it plays the week. While there is nothing to press it only keeps its place, for a keyboard that stands on it. A day that runs goes without the time in its name, which would be read out every half hour. */
export function ClockButton({ clock, onTap, style, ...size }) {
  const { off, phase, text, label } = clock;
  return <button type="button" onClick={off ? undefined : onTap} aria-disabled={off || undefined} aria-label={phase === 'open' ? label : `${text}. ${label}`} style={{ padding: 0, border: 0, background: 'transparent', cursor: off ? 'default' : 'pointer', ...style }}><Clock clock={clock} onTap={onTap} {...size} /></button>;
}


/** The two sides and the seam between them (model/stageModel.js splitAt). */
export const Ground = ({ mineShape, seamShape, style }) => (
  <div aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: `linear-gradient(200deg, ${C.theirs} 0%, ${C.theirsMid} 42%, ${C.theirsDeep} 100%)`, ...style }}>
    <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(160deg, ${C.mine} 0%, ${C.mineMid} 46%, ${C.mineDeep} 100%)`, clipPath: mineShape, transition: 'clip-path .55s ease-out' }} />
    <div style={{ position: 'absolute', inset: 0, filter: `drop-shadow(0 0 7px ${tint('white', 65)})` }}>
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${C.seamTop}, ${C.seamEnd})`, clipPath: seamShape, transition: 'clip-path .55s ease-out' }} />
    </div>
  </div>
);

/** A side's name and its score. `at` says where it stands and how large it is. A long name takes no more than its own half. */
export const Score = ({ side, name, value, at, ink, large }) => {
  const [size, line] = at.name || [13.5, 16], [digit, high, room = Infinity] = at.score;
  return (
    <div style={{ position: 'absolute', [side]: at.inset, bottom: at.bottom, maxWidth: `calc(50% - ${at.inset + 5}px)`, textAlign: side, transition: glide(`${side}, bottom`, MOVE), pointerEvents: 'none' }}>
      <div style={{ height: line, ...type(size, line, 600), color: ink, opacity: large ? 1 : 0, transition: glide('opacity', 0.3), ...ONE_LINE }}>{name}</div>
      <div style={{ ...DIGITS_TIGHT, fontSize: Math.round(digit * Math.min(1, room / value.length)), lineHeight: `${high}px`, transition: glide('font-size, line-height', MOVE) }}>{value}</div>
    </div>
  );
};

/** Darker corners behind the two names and scores, so the figures never cost them their contrast. */
export const Corners = ({ shown, style }) => <div aria-hidden="true" style={{ position: 'absolute', inset: 0, ...style, background: `radial-gradient(58% 74% at 0% 100%, ${C.shade} 0%, transparent 100%), radial-gradient(58% 74% at 100% 100%, ${C.shade} 0%, transparent 100%)`, opacity: shown ? 1 : 0, transition: glide('opacity', 0.3), pointerEvents: 'none' }} />;

/** A side's agent, drawn once at its large size and scaled, so it glides when the stage folds. Every side has one here: a team whose coach nobody knows shows its research agent, where the group's table leaves the place empty. */
export const Side = ({ side, place: [size, x, y], drawn, ...figure }) => (
  <div style={{ position: 'absolute', [side]: x, top: y, width: drawn, height: drawn, transform: `scale(${size / drawn})`, transformOrigin: side === 'left' ? '0 0' : '100% 0', transition: glide(`${side}, top, transform`, MOVE), pointerEvents: 'none' }}>
    <Figure size={drawn} alive {...figure} />
  </div>
);

/** @param {boolean} [o.folded] small on Match too: something else has the screen */
export default function Stage({ facts, tab, folded = false, calm, hint, onGo, onClock }) {
  const narrow = useNarrowScreen(), large = tab === 'match' && !folded, at = large ? LARGE : narrow ? NARROW : SMALL, { mine, theirs, result, mineShape, seamShape, clock } = stageModel(facts, large);
  const { me, rival, coach, group } = facts, ground = { inset: `${TAB_ROW}px 0 0`, borderRadius: `0 0 ${at.radius}px ${at.radius}px` };
  const clockAt = large ? { height: 34, size: 13 } : { height: 28, size: 12.5 };
  const help = onClock && clockHelp(clock, tab, hint, 'Tap'), pill = onClock
    ? <ClockButton clock={clock} onTap={onClock} {...clockAt} style={{ height: 44 }} />
    : <Clock clock={clock} {...clockAt} />;
  return (
    <header style={{ position: 'relative', zIndex: LAYER.stage, flex: 'none', height: at.height, transition: glide('height', MOVE) }}>
      <Ground mineShape={mineShape} seamShape={seamShape} style={ground} />
      {at !== NARROW && <><Side side="right" place={at.theirs} drawn={LARGE.theirs[0]} coach={rival.coach} owner="rival" calm={calm} /><Side side="left" place={at.mine} drawn={LARGE.mine[0]} coach={coach.id} calm={calm} /></>}
      <Corners shown={large} style={ground} />
      <Tabs tab={tab} onGo={onGo} />
      {large ? (
        <>
          <div style={{ position: 'absolute', left: 18, top: 54, animation: 'fg-fade .3s ease-out both' }}>
            <div style={type(14, 19, 700)}>Week {group.week}</div>
            <div style={{ ...type(12.5, 16), color: C.mineInk }}>{group.name}</div>
          </div>
          <div style={{ position: 'absolute', right: 10, top: onClock ? 49 : 54, animation: 'fg-fade .3s ease-out both' }}>{pill}</div>
        </>
      ) : (
        <div style={{ position: 'absolute', left: 0, right: 0, top: onClock ? 43 : 51, display: 'flex', flexDirection: 'column', alignItems: 'center', animation: 'fg-fade .3s .08s ease-out both' }}>
          {pill}
          <span style={{ height: 18, marginTop: onClock ? -5 : 3, padding: '0 9px', borderRadius: 9, background: tint('bg-dashboard', 92), ...type(12, 18, 700), pointerEvents: 'none' }}>{result}</span>
        </div>
      )}
      {help && ( // under the clock, which is at the right of the large stage and in the middle of the small one
        <div style={{ position: 'absolute', zIndex: 2, ...(large ? { right: 14 } : { left: 0, right: 0, width: 'fit-content', margin: '0 auto' }), top: 99, padding: '8px 12px', borderRadius: 12, background: C.ink, color: C.onInk, ...type(13, 17, 600), boxShadow: `0 10px 30px ${C.drop}`, animation: help.moves ? 'fg-nudge 1.8s ease-in-out infinite' : undefined, pointerEvents: 'none' }}>
          <span aria-hidden="true" style={{ position: 'absolute', right: large ? 26 : 'calc(50% - 6px)', top: -5, width: 12, height: 12, background: C.ink, transform: 'rotate(45deg)', borderRadius: 2 }} />
          {help.text}
        </div>
      )}
      <Score side="left" name={me.name} value={mine} at={at} ink={C.mineInk} large={large} />
      <Score side="right" name={rival.name} value={theirs} at={at} ink={C.theirsInk} large={large} />
    </header>
  );
}
