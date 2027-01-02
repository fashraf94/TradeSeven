// src/components/Flagship/parts/PatternPlay.jsx
//
// "PLAY THE PATTERN" IN THE GAME: the player of Ideas, used as it is. At rest it
// is the bar alone and the chart opens under it, so the button stays where the
// finger is. Where the player asked for a pattern already it starts by itself,
// with the chart on top. What it plays is a picture of one chart
// (../model/replayModel.js).

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { chartOf } from '../../CommandCenter/hub/planChartModel';
import { playOf } from '../../CommandCenter/hub/planPlayModel';
import usePlanPlay from '../../CommandCenter/hub/usePlanPlay';
import PlanChart, { AverageNames } from '../../CommandCenter/sections/PlanChart';
import { Bar, OverTheChart, Steps } from '../../CommandCenter/sections/PlanPlayer';
import { C, HIDDEN, tint } from '../gameStyle';
import { Button } from './Buttons';

/** The same object as long as nothing in the picture has changed: a new one would end the play. */
function useSame(picture) {
  const now = JSON.stringify(picture);
  return useMemo(() => JSON.parse(now), [now]);
}

/**
 * @param {Object} o
 * @param {Object} o.picture      replayOf's answer. One that changes while it plays waits until the replay is closed
 * @param {string} o.symbol
 * @param {string} [o.name]       the company's name, for a screen reader
 * @param {boolean} [o.calm]      nothing moves: it opens on its end and goes on by a step at a time
 * @param {boolean} [o.starts]    it opens and plays by itself, and the keyboard goes to its button
 * @param {React.ReactNode} [o.head] what stands over it and belongs to it: which pattern this is
 * @param {string} [o.close]      what the button under the steps says
 * @param {Function} [o.onClose]  what closing it does besides
 */
export default function PatternPlay({ picture: given, symbol, name, calm = false, starts = false, head = null, close = 'Close the replay', onClose }) {
  const same = useSame(given), [held, hold] = useState(starts ? same : null), picture = held ?? same;
  const play = useMemo(() => playOf(picture), [picture]), player = usePlanPlay(play, { reducedMotion: calm }), chart = useMemo(() => chartOf(picture, { phone: true, playing: true }), [picture]);
  const box = useRef(null), button = useRef(null), first = useRef(player.press), { open, frame } = player, lit = frame && frame.lit >= 0 ? picture.steps[frame.lit] : null;
  useEffect(() => { if (starts) { first.current(); button.current?.focus({ preventScroll: true }); } }, [starts]);
  // it needs the whole view, so it goes to the top of it
  useLayoutEffect(() => {
    const view = open && box.current.closest('[data-scroll]');
    if (view) view.scrollTo?.({ top: Math.max(0, view.scrollTop + box.current.getBoundingClientRect().top - view.getBoundingClientRect().top - 8), behavior: calm ? 'auto' : 'smooth' });
  }, [open, calm]);

  const press = () => { if (!open) hold(same); player.press(); }, shut = () => { player.close(); hold(null); button.current?.focus({ preventScroll: true }); onClose?.(); };
  const steps = <Steps picture={picture} row={{ name, symbol }} player={player} />, bar = <Bar picture={picture} player={{ ...player, press }} button={button} />;
  const card = open && (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, margin: starts ? '0 0 10px' : '10px 0 0', padding: 12, borderRadius: 18, border: `1px solid ${tint('gold', 42)}`, background: C.card }}>
      <OverTheChart picture={picture} phone open lit={lit} tiles={frame.ended && !!picture.tiles} />
      <PlanChart picture={picture} chart={chart} name={name || symbol} phone frame={frame} />
      <AverageNames picture={picture} whole={frame.shown === picture.candles.days.length} />
    </div>
  );
  return (
    <div ref={box}>
      {head}
      {starts && card}
      {bar}
      {!starts && card}
      {open ? <><div style={{ margin: '12px -2px 0' }}>{steps}</div><Button kind="ghost" onPress={shut} style={{ marginTop: 10 }}>{close}</Button></> : <div style={HIDDEN}>{steps}</div>}
      <div role="status" style={HIDDEN}>{lit ? `Step ${lit.number}. ${lit.heading}. ${lit.line}` : ''}</div>
    </div>
  );
}
